from __future__ import annotations

import re
import sys
from dataclasses import dataclass
from datetime import date
from pathlib import Path

try:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.utils import ImageReader
    from reportlab.pdfgen import canvas
except ImportError:
    print(
        "Missing dependency: reportlab. Install with: pip install reportlab",
        file=sys.stderr,
    )
    sys.exit(1)


ROOT = Path(__file__).resolve().parents[1]
DOCS_DIR = ROOT / "docs"
GUIDE_MD_PATH = DOCS_DIR / "SELLERS_GUIDE.md"
GUIDE_IMAGES_ROOT = DOCS_DIR / "guide-images"
OUTPUT_PDF_PATH = DOCS_DIR / "SELLERS_GUIDE.pdf"

IMAGE_CAPTION = {
    "01-home.png": "Home page",
    "02-for-sale.png": "For Sale listings",
    "03-to-rent.png": "To Rent listings",
    "04-commercial-for-sale.png": "Commercial listings",
    "05-areas.png": "Areas directory",
    "06-developments.png": "Developments",
    "07-estate-agents.png": "Estate agents",
    "08-contact.png": "Contact page",
    "09-agent-login.png": "Agent login",
    "10-agent-register.png": "Agent registration",
    "11-agent-subscription-public.png": "Agent subscription overview",
    "12-agent-dashboard.png": "Agent dashboard",
    "13-agent-listings.png": "My listings",
    "14-agent-listings-new.png": "Create a new listing",
    "15-agent-subscription.png": "Subscription management",
}


@dataclass
class ParsedBlock:
    kind: str
    text: str = ""
    heading_level: int = 0
    marker: str = ""
    image_ref: str = ""


@dataclass
class ParsedGuide:
    blocks: list[ParsedBlock]


def latest_screenshot_dir(root: Path) -> Path:
    if not root.exists():
        raise FileNotFoundError(f"Screenshots root not found: {root}")

    candidates = [
        path
        for path in root.iterdir()
        if path.is_dir() and re.fullmatch(r"\d{4}-\d{2}-\d{2}", path.name)
    ]
    if not candidates:
        raise FileNotFoundError(f"No dated screenshot folders found in {root}")
    return sorted(candidates, key=lambda p: p.name)[-1]


def parse_guide_markdown(markdown_path: Path) -> ParsedGuide:
    if not markdown_path.exists():
        raise FileNotFoundError(f"Guide markdown not found: {markdown_path}")

    blocks: list[ParsedBlock] = []
    in_code_block = False

    for raw_line in markdown_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.rstrip()
        stripped = line.strip()

        if stripped.startswith("```"):
            in_code_block = not in_code_block
            continue

        if in_code_block:
            if stripped:
                blocks.append(ParsedBlock(kind="paragraph", text=stripped))
            else:
                blocks.append(ParsedBlock(kind="spacer"))
            continue

        if not stripped:
            blocks.append(ParsedBlock(kind="spacer"))
            continue

        image_match = re.match(r"^!\[[^\]]*]\(([^)]+)\)\s*$", stripped)
        if image_match:
            blocks.append(ParsedBlock(kind="image", image_ref=image_match.group(1)))
            continue

        heading_match = re.match(r"^(#{1,3})\s+(.+)$", stripped)
        if heading_match:
            blocks.append(
                ParsedBlock(
                    kind="heading",
                    heading_level=len(heading_match.group(1)),
                    text=heading_match.group(2).strip(),
                )
            )
            continue

        bullet_match = re.match(r"^[-*]\s+(.+)$", stripped)
        if bullet_match:
            blocks.append(ParsedBlock(kind="bullet", text=bullet_match.group(1).strip()))
            continue

        numbered_match = re.match(r"^(\d+)\.\s+(.+)$", stripped)
        if numbered_match:
            blocks.append(
                ParsedBlock(
                    kind="numbered",
                    marker=f"{numbered_match.group(1)}.",
                    text=numbered_match.group(2).strip(),
                )
            )
            continue

        blocks.append(ParsedBlock(kind="paragraph", text=stripped))

    return ParsedGuide(blocks=blocks)


def wrap_text(c: canvas.Canvas, text: str, font_name: str, font_size: int, max_width: float) -> list[str]:
    words = text.split()
    if not words:
        return [""]

    lines: list[str] = []
    current = words[0]

    for word in words[1:]:
        candidate = f"{current} {word}"
        if c.stringWidth(candidate, font_name, font_size) <= max_width:
            current = candidate
        else:
            lines.append(current)
            current = word

    lines.append(current)
    return lines


def ensure_page_space(
    c: canvas.Canvas,
    y: float,
    required_space: float,
    page_height: float,
    margin: float,
) -> float:
    if y - required_space < margin:
        c.showPage()
        c.setTitle("Seller's Guide for Agents")
        return page_height - margin
    return y


def draw_image(
    c: canvas.Canvas,
    image_path: Path,
    y: float,
    page_width: float,
    page_height: float,
    margin: float,
) -> float:
    if not image_path.exists():
        c.setFont("Helvetica", 10)
        c.drawString(margin, y, f"(Screenshot not found: {image_path.name})")
        return y - 18

    c.setFont("Helvetica-Bold", 11)
    c.drawString(margin, y, "Screenshot")
    y -= 14

    image = ImageReader(str(image_path))
    img_width, img_height = image.getSize()
    available_width = page_width - (2 * margin)
    available_height = max(y - margin - 20, 120)
    scale = min(available_width / img_width, available_height / img_height)
    draw_width = img_width * scale
    draw_height = img_height * scale

    x = margin + (available_width - draw_width) / 2
    img_y = y - draw_height
    c.drawImage(
        str(image_path),
        x,
        img_y,
        width=draw_width,
        height=draw_height,
        preserveAspectRatio=True,
        mask="auto",
    )

    # Thin light-gray border around the screenshot.
    border_padding = 1.5
    c.setStrokeColorRGB(0.82, 0.82, 0.82)
    c.setLineWidth(0.65)
    c.rect(
        x - border_padding,
        img_y - border_padding,
        draw_width + (2 * border_padding),
        draw_height + (2 * border_padding),
        stroke=1,
        fill=0,
    )

    caption = IMAGE_CAPTION.get(image_path.name, "Screenshot")
    caption_lines = wrap_text(c, caption, "Helvetica", 9, available_width - 20)
    caption_y = img_y - 16
    c.setFont("Helvetica", 9)
    c.setFillColorRGB(0.42, 0.42, 0.42)
    for line in caption_lines:
        line_width = c.stringWidth(line, "Helvetica", 9)
        caption_x = margin + ((available_width - line_width) / 2)
        c.drawString(caption_x, caption_y, line)
        caption_y -= 12
    c.setFillColorRGB(0, 0, 0)

    return caption_y - 4


def resolve_image_path(image_ref: str, screenshot_dir: Path) -> Path:
    normalized_ref = image_ref.strip()
    if normalized_ref.startswith("./"):
        normalized_ref = normalized_ref[2:]

    referenced_path = Path(normalized_ref)
    if referenced_path.is_absolute():
        return referenced_path

    if normalized_ref.startswith("guide-images/"):
        return DOCS_DIR / normalized_ref

    return screenshot_dir / referenced_path.name


def render_pdf(parsed: ParsedGuide, screenshot_dir: Path, output_path: Path) -> None:
    page_width, page_height = A4
    margin = 48
    c = canvas.Canvas(str(output_path), pagesize=A4)
    c.setTitle("Seller's Guide for Agents")

    # Cover page
    c.setFont("Helvetica-Bold", 28)
    c.drawString(margin, page_height - 120, "v-property")
    c.setFont("Helvetica-Bold", 24)
    c.drawString(margin, page_height - 160, "Seller's Guide for Agents")
    c.setFont("Helvetica", 12)
    c.drawString(margin, page_height - 190, f"Generated: {date.today().isoformat()}")
    c.drawString(margin, page_height - 210, f"Screenshots: {screenshot_dir.name}")
    c.setFont("Helvetica", 11)
    c.drawString(
        margin,
        page_height - 250,
        "Simple, practical steps for subscriptions, listings, reviews, and enquiries.",
    )

    c.showPage()
    c.setTitle("Seller's Guide for Agents")
    y = page_height - margin

    for block in parsed.blocks:
        if block.kind == "spacer":
            y -= 7
            continue

        if block.kind == "heading":
            heading_styles = {
                1: ("Helvetica-Bold", 18, 24),
                2: ("Helvetica-Bold", 14, 20),
                3: ("Helvetica-Bold", 12, 18),
            }
            font_name, font_size, line_spacing = heading_styles.get(
                block.heading_level, ("Helvetica-Bold", 12, 18)
            )
            text_width = page_width - (2 * margin)
            heading_lines = wrap_text(c, block.text, font_name, font_size, text_width)
            y = ensure_page_space(
                c,
                y,
                (len(heading_lines) * line_spacing) + 10,
                page_height,
                margin,
            )
            c.setFont(font_name, font_size)
            for heading_line in heading_lines:
                c.drawString(margin, y, heading_line)
                y -= line_spacing
            y -= 3
            continue

        if block.kind == "paragraph":
            c.setFont("Helvetica", 10)
            paragraph_lines = wrap_text(
                c, block.text, "Helvetica", 10, page_width - (2 * margin)
            )
            y = ensure_page_space(
                c, y, len(paragraph_lines) * 14, page_height, margin
            )
            for paragraph_line in paragraph_lines:
                c.drawString(margin, y, paragraph_line)
                y -= 14
            y -= 2
            continue

        if block.kind == "bullet":
            bullet_symbol = "\u2022"
            bullet_x = margin + 4
            text_x = margin + 20
            c.setFont("Helvetica", 10)
            bullet_lines = wrap_text(
                c,
                block.text,
                "Helvetica",
                10,
                page_width - margin - text_x,
            )
            y = ensure_page_space(
                c, y, (len(bullet_lines) * 14) + 2, page_height, margin
            )
            for line_index, bullet_line in enumerate(bullet_lines):
                if line_index == 0:
                    c.drawString(bullet_x, y, bullet_symbol)
                c.drawString(text_x, y, bullet_line)
                y -= 14
            y -= 2
            continue

        if block.kind == "numbered":
            number_x = margin + 4
            text_x = margin + 24
            c.setFont("Helvetica", 10)
            numbered_lines = wrap_text(
                c,
                block.text,
                "Helvetica",
                10,
                page_width - margin - text_x,
            )
            y = ensure_page_space(
                c, y, (len(numbered_lines) * 14) + 2, page_height, margin
            )
            for line_index, numbered_line in enumerate(numbered_lines):
                if line_index == 0:
                    c.drawString(number_x, y, block.marker)
                c.drawString(text_x, y, numbered_line)
                y -= 14
            y -= 2
            continue

        if block.kind == "image":
            image_path = resolve_image_path(block.image_ref, screenshot_dir)
            y = ensure_page_space(c, y, 220, page_height, margin)
            y = draw_image(c, image_path, y, page_width, page_height, margin)

    c.save()


def main() -> None:
    parsed = parse_guide_markdown(GUIDE_MD_PATH)
    screenshot_dir = latest_screenshot_dir(GUIDE_IMAGES_ROOT)
    render_pdf(parsed, screenshot_dir, OUTPUT_PDF_PATH)
    print(f"Generated {OUTPUT_PDF_PATH}")


if __name__ == "__main__":
    main()
