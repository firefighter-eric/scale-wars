import { ink } from './ink.ts'
import openai from '@lobehub/icons-static-svg/icons/openai.svg'
import anthropic from '@lobehub/icons-static-svg/icons/anthropic.svg'
import xai from '@lobehub/icons-static-svg/icons/xai.svg'
import google from '@lobehub/icons-static-svg/icons/google.svg'
import qwen from '@lobehub/icons-static-svg/icons/qwen.svg'
import deepseek from '@lobehub/icons-static-svg/icons/deepseek.svg'
import glm from '@lobehub/icons-static-svg/icons/zai.svg'
import minimax from '@lobehub/icons-static-svg/icons/minimax.svg'
import meta from '@lobehub/icons-static-svg/icons/meta.svg'
import mistral from '@lobehub/icons-static-svg/icons/mistral.svg'
import { labs } from '../../content/labs.ts'
const marks = [openai, anthropic, xai, google, qwen, deepseek, glm, minimax, meta, mistral]
export function Logo({ id }: { id: number }) {
  return (
    <i
      aria-hidden
      className="logo"
      style={{ maskImage: 'url("' + marks[id] + '")', background: ink(labs[id]!.color) }}
    />
  )
}
