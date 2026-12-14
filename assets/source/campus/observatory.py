"""The bay observatory. One set of contours for the 3D signage and app icon."""

from math import sin, cos, pi


def clip(points, edge, side):
    def distance(p):
        return (p[0] - (p[1] - 21) * 0.71 - edge) * side

    polygon = []
    for a, b in zip(points[-1:] + points[:-1], points):
        start, end = distance(a), distance(b)
        if (start > 0) != (end > 0):
            t = start / (start - end)
            polygon.append(tuple(x + (y - x) * t for x, y in zip(a, b)))
        if end > 0:
            polygon.append(b)
    return polygon


def contours(n=32):
    # A slot in the roof aligns with the rising sun.
    dome = [(49 + 45*cos(pi*i/n), 21 + 45*sin(pi*i/n)) for i in range(n+1)]
    sun = [(85 + 9*cos(2*pi*i/n), 69 + 9*sin(2*pi*i/n)) for i in range(n)]
    return [
        [(0,0), (98,0), (98,12), (0,12)],
        clip(dome, 30, -1),
        clip(dome, 43, 1),
        sun,
    ]


if __name__ == '__main__':
    # Use more arc samples on desktop, where the icon may be 1024px across.
    shapes = []
    for i, outline in enumerate(contours(96)):
        coordinates = ' '.join(f'{x:.3f},{78-y:.3f}' for x,y in outline)
        color = '#FFC270' if i == 3 else '#FFF8E9'
        shapes.append(f'    <polygon fill="{color}" points="{coordinates}"/>')
    print('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">')
    print('  <rect width="128" height="128" rx="28" fill="#A23F25"/>')
    print('  <g transform="translate(15 23)">')
    print('\n'.join(shapes))
    print('  </g>\n</svg>')
