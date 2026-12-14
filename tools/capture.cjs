// Runs in the unbundled app's isolated test process. Capture only this webContents.
// Step the renderer clock at a fixed interval so encoder load cannot speed up motion.
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { execFileSync, spawn } = require('node:child_process')
const { readFile, writeFile, mkdir, rename } = require('node:fs/promises')
const { setTimeout: delay } = require('node:timers/promises')

const path = '.cache/reel/'
const board = process.argv.includes('--board')
function movie(size, fps) {
  for (const tool of ['ffmpeg', 'ffprobe']) execFileSync(tool, ['-version'], { stdio: 'ignore' })
  const encoder = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-nostdin',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'bgra',
      '-s',
      size.width + 'x' + size.height,
      '-r',
      '' + fps,
      '-i',
      'pipe:0',
      '-i',
      path + 'sound.wav',
      '-f',
      'ffmetadata',
      '-i',
      path + 'chapters.txt',
      '-i',
      path + 'captions.srt',
      '-map',
      '0:v',
      '-map',
      '1:a',
      '-map',
      '3:s',
      '-map_chapters',
      '2',
      '-map_metadata',
      '2',
      '-filter_threads',
      '2',
      '-vf',
      'scale=1920:1080:out_color_matrix=bt709:flags=lanczos,format=yuv420p',
      '-color_primaries',
      'bt709',
      '-colorspace',
      'bt709',
      '-color_trc',
      'bt709',
      '-threads',
      '4',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '16',
      '-c:a',
      'aac',
      '-ar',
      '48000',
      '-b:a',
      '160k',
      '-c:s',
      'mov_text',
      '-metadata:s:s:0',
      'language=zho',
      '-metadata:s:s:0',
      'handler_name=简体中文',
      '-disposition:s:0',
      '0',
      '-movflags',
      '+faststart',
      path + 'preview.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  // Surface early failures (including a missing codec) without an unhandled EPIPE.
  let failure
  encoder.stdin.on('error', (error) => {
    failure = error
  })
  return {
    async write(data) {
      if (failure) throw failure
      if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    },
    end: () => encoder.stdin.end(),
    done: once(encoder, 'close'),
  }
}

function verify({ fps, beat, beats, chapters }, count) {
  const {
    streams,
    chapters: points,
    format,
  } = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-of',
        'json',
        '-show_entries',
        'stream=codec_type,codec_name,width,height,channels,nb_frames,duration,avg_frame_rate:stream_tags=language:format=duration:chapter=start_time,end_time:chapter_tags=title',
        path + 'preview.mp4',
      ],
      { encoding: 'utf8' },
    ),
  )
  const stream = (kind) => streams.find((s) => s.codec_type === kind)
  const video = stream('video'),
    audio = stream('audio'),
    text = stream('subtitle')
  assert.equal(video.codec_name, 'h264')
  assert.equal(video.avg_frame_rate, fps + '/1')
  assert.equal(Number(video.nb_frames), count)
  assert.equal(video.width, 1920)
  assert.equal(video.height, 1080)
  assert.equal(audio.channels, 2)
  assert.equal(audio.codec_name, 'aac')
  for (const recording of [format, audio, video])
    assert(Math.abs(Number(recording.duration) - beat * beats) < 1 / fps, 'Unexpected runtime')
  assert.equal(text.tags.language, 'zho')
  assert.equal(text.codec_name, 'mov_text')
  assert.equal(points.length, chapters.length)
  for (const [i, [at, name]] of chapters.entries()) {
    assert.equal(points[i].tags.title, name)
    assert(Math.abs(points[i].start_time - at * beat) < 0.002)
    assert(Math.abs(points[i].end_time - (chapters[i + 1]?.[0] ?? beats) * beat) < 0.002)
  }
  console.log('Verified', points.length, 'chapters, Chinese captions, 1080p and stereo audio')
}

module.exports = async ({ win, js, until }) => {
  const page = win.webContents
  const timing = JSON.parse(await readFile(path + 'timing.json', 'utf8'))
  const { fps, beat, beats } = timing
  await mkdir(path + 'board', { recursive: true })
  await mkdir('output', { recursive: true })
  win.setContentSize(1280, 720)
  await until(
    'innerWidth===1280 && innerHeight===720 && document.querySelector(".campusStage").dataset.render==="live"',
  )
  await delay(600)
  const size = (await page.capturePage()).getSize()
  assert.equal(size.width * 9, size.height * 16)
  const encoder = board ? null : movie(size, fps)
  const start = Date.now()
  let frame = 0
  let seq = 0
  const f = (beats) => Math.round(beats * beat * fps)
  await js(`window.reelTime=performance.now()
    Object.defineProperty(performance,'now',{value:()=>window.reelTime,configurable:true})
    true`)

  async function segment(label, stop, beforeFrame) {
    const untilFrame = f(stop)
    const length = untilFrame - frame
    assert(length > 0, 'Shots must have positive duration')
    const still = label === 'title' ? Math.floor(length / 2) : length - 1
    const id = String(++seq).padStart(2, '0') + '-' + label
    console.log('Shot', id, 'frames', frame, untilFrame - 1, Math.round((Date.now() - start) / 100) / 10)
    for (let step = 0; step < length; step++) {
      const progress = step / Math.max(length - 1, 1)
      if (board && step % Math.ceil(length / 10) !== 0 && step !== still) {
        frame++
        continue
      }
      if (beforeFrame) await beforeFrame(progress, step)
      await js(
        `new Promise(done=>{window.reelTime+=1000/${fps};requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))})`,
      )
      if (encoder || step === still) {
        const image = await page.capturePage()
        const data = image.toBitmap()
        assert.equal(data.length, size.width * size.height * 4)
        if (encoder) await encoder.write(data)
        if (step === still)
          await writeFile(path + 'board/' + id + '.jpg', image.resize({ width: 960 }).toJPEG(92))
      }
      frame++
    }
  }
  async function finish(success) {
    await js('delete performance.now;delete window.reelTime')
    if (encoder) {
      encoder.end()
      assert.equal((await encoder.done)[0], 0)
    }
    if (!success) return
    assert.equal(frame, f(beats))
    if (encoder) {
      verify(timing, frame)
      await rename(path + 'preview.mp4', 'output/Scale-Wars.mp4')
    }
    console.log(board ? 'Board complete' : 'Film complete', seq, frame, 'frames')
  }
  return { segment, finish }
}
