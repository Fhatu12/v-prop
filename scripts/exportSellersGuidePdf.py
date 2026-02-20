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

SECTION_ORDER = [
    "Portal navigation",
    "Subscription",
    "Listing wizard",
    "Photos",
    "Review",
    "Enquiries",
    "Featured",
    "Troubleshooting",
    "Future sub-areas",
]

SECTION_IMAGE = {
    "Quick Start": "12-agent-dashboard.png",
    "Portal navigation": "12-agent-dashboard.png",
    "Subscription": "15-agent-subscription.png",
    "Listing wizard": "14-agent-listings-new.png",
    "Photos": "13-agent-listings.png",
    "Review": "13-agent-listings.png",
    "Enquiries": "08-contact.png",
    "Featured": "01-home.png",
    "Troubleshooting": "09-agent-login.png",
    "Future sub-areas": "05-areas.png",
}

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
class ParsedGuide:
    quick_start: list[str]
    sections: dict[str, list[str]]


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

    quick_start: list[str] = []
    sections: dict[str, list[str]] = {name: [] for name in SECTION_ORDER}

    current_key: str | None = None
    for raw_line in markdown_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if line.startswith("## "):
            heading = line[3:].strip()
            if heading.startswith("Quick Start:"):
                current_key = "Quick Start"
            elif heading in sections:
                current_key = heading
            else:
                current_key = None
            continue

        if not line.startswith("- "):
            continue

        bullet = line[2:].strip()
        if not bullet:
            continue

        if current_key == "Quick Start":
            quick_start.append(bullet)
        elif current_key in sections:
            sections[current_key].append(bullet)

    return ParsedGuide(quick_start=quick_start, sections=sections)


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


def draw_heading(c: canvas.Canvas, text: str, y: float, page_width: float, margin: float) -> float:
    c.setFont("Helvetica-Bold", 18)
    c.drawString(margin, y, text)
    return y - 24


def draw_bullets(
    c: canvas.Canvas,
    bullets: list[str],
    y: float,
    page_width: float,
    margin: float,
) -> float:
    c.setFont("Helvetica", 11)
    bullet_indent = 14
    text_width = page_width - (2 * margin) - bullet_indent

    for bullet in bullets:
        lines = wrap_text(c, bullet, "Helvetica", 11, text_width)
        for idx, line in enumerate(lines):
            prefix = "- " if idx == 0 else "  "
            c.drawString(margin, y, f"{prefix}{line}")
            y -= 14
        y -= 4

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


def new_page(c: canvas.Canvas, section_title: str, page_width: float, page_height: float, margin: float) -> float:
    c.showPage()
    c.setTitle("Seller's Guide for Agents")
    return draw_heading(c, section_title, page_height - margin, page_width, margin)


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

    # Quick Start page
    y = new_page(
        c,
        "Quick Start: Get your first listing live (minimum steps)",
        page_width,
        page_height,
        margin,
    )
    y = draw_bullets(c, parsed.quick_start, y, page_width, margin)
    quick_image = screenshot_dir / SECTION_IMAGE["Quick Start"]
    draw_image(c, quick_image, y, page_width, page_height, margin)

    # One section per page for readability.
    for section in SECTION_ORDER:
        y = new_page(c, section, page_width, page_height, margin)
        y = draw_bullets(c, parsed.sections.get(section, []), y, page_width, margin)
        image_name = SECTION_IMAGE.get(section)
        if image_name:
            image_path = screenshot_dir / image_name
            draw_image(c, image_path, y, page_width, page_height, margin)

    c.save()


def main() -> None:
    parsed = parse_guide_markdown(GUIDE_MD_PATH)
    screenshot_dir = latest_screenshot_dir(GUIDE_IMAGES_ROOT)
    render_pdf(parsed, screenshot_dir, OUTPUT_PDF_PATH)
    print(f"Generated {OUTPUT_PDF_PATH}")


if __name__ == "__main__":
    main()
