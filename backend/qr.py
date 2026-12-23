"""Zero-dependency standard ISO/IEC 18004 QR Code (Byte mode, EC-L) SVG generator."""

from typing import List, Tuple

# (version, total_codewords, ec_codewords, data_codewords, alignment_positions)
_VERSIONS: List[Tuple[int, int, int, int, Tuple[int, ...]]] = [
    (1, 26, 7, 19, ()),
    (2, 44, 10, 34, (6, 18)),
    (3, 70, 15, 55, (6, 22)),
    (4, 100, 20, 80, (6, 26)),
    (5, 134, 26, 108, (6, 30)),
    (6, 172, 36, 136, (6, 34)),
]

_GF_EXP = [1] * 512
_GF_LOG = [0] * 256
_x = 1
for _i in range(1, 256):
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
    _GF_EXP[_i] = _x
    _GF_LOG[_x] = _i
for _i in range(255, 512):
    _GF_EXP[_i] = _GF_EXP[_i - 255]


def _gf_mul(a: int, b: int) -> int:
    if a == 0 or b == 0:
        return 0
    return _GF_EXP[_GF_LOG[a] + _GF_LOG[b]]


def _rs_generator(degree: int) -> List[int]:
    poly = [1]
    for i in range(degree):
        root = _GF_EXP[i]
        nxt = [0] * (len(poly) + 1)
        for j, coef in enumerate(poly):
            nxt[j] ^= coef
            nxt[j + 1] ^= _gf_mul(coef, root)
        poly = nxt
    return poly


def _rs_encode(data: List[int], ec_count: int) -> List[int]:
    gen = _rs_generator(ec_count)
    buf = list(data) + [0] * ec_count
    for i in range(len(data)):
        coef = buf[i]
        if coef != 0:
            for j in range(1, len(gen)):
                buf[i + j] ^= _gf_mul(gen[j], coef)
    return buf[len(data) :]


def _encode_data(payload: bytes) -> Tuple[int, List[int]]:
    for ver, _tot, ec_cnt, data_cnt, _align in _VERSIONS:
        if len(payload) + 2 <= data_cnt:
            bits: List[int] = []

            def push(val: int, width: int) -> None:
                for shift in range(width - 1, -1, -1):
                    bits.append((val >> shift) & 1)

            push(0b0100, 4)  # Byte mode
            push(len(payload), 8)
            for b in payload:
                push(b, 8)
            max_bits = data_cnt * 8
            for _ in range(min(4, max_bits - len(bits))):
                bits.append(0)
            while len(bits) % 8 != 0:
                bits.append(0)
            codewords = [
                sum(bits[i + j] << (7 - j) for j in range(8))
                for i in range(0, len(bits), 8)
            ]
            pad_bytes = (0xEC, 0x11)
            idx = 0
            while len(codewords) < data_cnt:
                codewords.append(pad_bytes[idx % 2])
                idx += 1
            ec = _rs_encode(codewords, ec_cnt)
            return ver, codewords + ec
    raise ValueError("QR payload exceeds supported length")


def _build_matrix(ver: int, codewords: List[int]) -> List[List[int]]:
    size = 17 + ver * 4
    grid = [[-1] * size for _ in range(size)]
    reserved = [[False] * size for _ in range(size)]

    def set_mod(r: int, c: int, val: int, lock: bool = True) -> None:
        if 0 <= r < size and 0 <= c < size:
            grid[r][c] = val
            if lock:
                reserved[r][c] = True

    def place_finder(r0: int, c0: int) -> None:
        for dr in range(-1, 8):
            for dc in range(-1, 8):
                r, c = r0 + dr, c0 + dc
                if not (0 <= r < size and 0 <= c < size):
                    continue
                if dr in (-1, 7) or dc in (-1, 7):
                    set_mod(r, c, 0)
                elif dr in (0, 6) or dc in (0, 6) or (2 <= dr <= 4 and 2 <= dc <= 4):
                    set_mod(r, c, 1)
                else:
                    set_mod(r, c, 0)

    place_finder(0, 0)
    place_finder(0, size - 7)
    place_finder(size - 7, 0)

    align = _VERSIONS[ver - 1][4]
    for r0 in align:
        for c0 in align:
            if reserved[r0][c0]:
                continue
            for dr in range(-2, 3):
                for dc in range(-2, 3):
                    val = 1 if (abs(dr) == 2 or abs(dc) == 2 or (dr == 0 and dc == 0)) else 0
                    set_mod(r0 + dr, c0 + dc, val)

    for i in range(8, size - 8):
        val = 1 if i % 2 == 0 else 0
        if not reserved[6][i]:
            set_mod(6, i, val)
        if not reserved[i][6]:
            set_mod(i, 6, val)

    set_mod(size - 8, 8, 1)  # Dark module

    # Reserve format info areas, then fill with EC-L + Mask 0 (0x77C4)
    fmt_bits = [(0x77C4 >> (14 - i)) & 1 for i in range(15)]
    coords_a = [(8, i) for i in range(6)] + [(8, 7), (8, 8), (7, 8)] + [(5 - i, 8) for i in range(6)]
    coords_b = [(size - 1 - i, 8) for i in range(7)] + [(8, size - 8 + i) for i in range(8)]
    for idx in range(15):
        ra, ca = coords_a[idx]
        rb, cb = coords_b[idx]
        set_mod(ra, ca, fmt_bits[idx])
        set_mod(rb, cb, fmt_bits[idx])

    # Place data bits with mask 0: (r + c) % 2 == 0
    bit_stream = [(cw >> s) & 1 for cw in codewords for s in range(7, -1, -1)]
    bit_idx = 0
    col = size - 1
    upward = True
    while col > 0:
        if col == 6:
            col -= 1
        rows = range(size - 1, -1, -1) if upward else range(size)
        for r in rows:
            for c in (col, col - 1):
                if not reserved[r][c]:
                    bit = bit_stream[bit_idx] if bit_idx < len(bit_stream) else 0
                    bit_idx += 1
                    grid[r][c] = bit ^ (1 if (r + c) % 2 == 0 else 0)
        upward = not upward
        col -= 2

    return grid


def generate_qr_svg(text: str, box_size: int = 6, border: int = 4) -> str:
    """Render a standard scannable QR code as a crisp standalone SVG string."""
    ver, codewords = _encode_data(text.encode("utf-8"))
    grid = _build_matrix(ver, codewords)
    n = len(grid)
    dim = (n + border * 2) * box_size

    paths: List[str] = []
    for r, row in enumerate(grid):
        for c, cell in enumerate(row):
            if cell == 1:
                x = (c + border) * box_size
                y = (r + border) * box_size
                paths.append(f"M{x},{y}h{box_size}v{box_size}h-{box_size}z")

    path_d = "".join(paths)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {dim} {dim}" '
        f'width="{dim}" height="{dim}" role="img" aria-label="QR Koku Reçetesi">'
        f'<rect width="{dim}" height="{dim}" fill="#ffffff"/>'
        f'<path d="{path_d}" fill="#1E1E24"/>'
        f"</svg>"
    )
