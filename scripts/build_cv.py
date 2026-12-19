import re
import os
import tempfile
from datetime import datetime, timezone
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any
from collections.abc import Sequence

DEFAULT_SOURCE_DATE_EPOCH = 1785240000  # 2026-07-28 12:00:00 UTC
BUILD_EPOCH = int(os.environ.get("SOURCE_DATE_EPOCH", DEFAULT_SOURCE_DATE_EPOCH))
os.environ.setdefault("SOURCE_DATE_EPOCH", str(BUILD_EPOCH))
ZIP_DATE_TIME = datetime.fromtimestamp(max(BUILD_EPOCH, 315532800), timezone.utc).timetuple()[:6]

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.shared import Inches, Mm, Pt
from reportlab import rl_config
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import KeepTogether, PageBreak, Paragraph, SimpleDocTemplate

rl_config.invariant = 1

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
PUBLIC.mkdir(parents=True, exist_ok=True)
DOCX_PATH = PUBLIC / "Joshua_Nwachinemere_CV.docx"
PDF_PATH = PUBLIC / "Joshua_Nwachinemere_CV.pdf"

NAME = "JOSHUA NWACHINEMERE"
HEADLINE = "AI Engineer | LLM Applications, RAG and IT Support"
EMAIL = "joshua0nwachinemere@gmail.com"
PHONE = "+44 7344 403642"
LOCATION = "Newcastle upon Tyne"
WORK_RIGHT = "Right to work in the UK: Student visa"

GITHUB_URL = "https://github.com/dk3yyyy"
LINKEDIN_URL = "https://www.linkedin.com/in/joshua-nwachinemere"
PORTFOLIO_URL = os.environ.get("SITE_ORIGIN", "https://joshua-nwachinemere.pages.dev").rstrip("/")
PORTFOLIO_LABEL = re.sub(r"^https?://", "", PORTFOLIO_URL)
URL_PATTERN = re.compile(r"https://[^\s|]+")

SUMMARY = (
    "AI engineer building Python systems for retrieval-augmented generation (RAG), multimodal inference and model "
    "evaluation, with hands-on IT support experience. Founded VolyxAI, a controlled AI workflow product with human "
    "approval and audit built in; released a cross-platform desktop AI assistant; and had 13 pull requests merged "
    "into projects including the OpenAI Agents SDK and Microsoft Agent Framework. Studying MSc Artificial "
    "Intelligence at Northumbria University."
)

SKILLS = [
    "Languages: Python, SQL, JavaScript (Electron), Swift",
    "LLM and retrieval: RAG, semantic retrieval, BM25, ChromaDB, LangChain, citation validation, structured outputs, "
    "provider routing, multimodal inference, voice AI; OpenAI, Anthropic, Gemini and Azure AI Foundry APIs, Ollama, "
    "Deepgram, whisper.cpp",
    "ML and evaluation: retrieval benchmarking, temporal (rolling-origin) evaluation, scikit-learn, XGBoost, pandas, "
    "feature engineering",
    "Backend and infrastructure: FastAPI, asyncio, REST APIs, n8n, webhooks, SQLAlchemy, Streamlit, PostgreSQL, "
    "SQLite, Redis, Docker, GitHub Actions, Linux, pytest",
    "IT support: first-line support, ticket logging, hardware troubleshooting, OS installation, software set-up, "
    "user accounts, network and cloud troubleshooting, asset records",
]

EXPERIENCE = [
    {
        "role": "Founder, VolyxAI",
        "org": "",
        "date": "Nov 2025 - Sept 2026",
        "bullets": [
            "Founded VolyxAI to build controlled AI workflows for operations teams in logistics, business operations, "
            "hospitality, transport and aviation, covering intake, scheduling, document collection and follow-up.",
            "Designed a configurable autonomy model, set per workflow and per step: AI drafts only, AI runs with human "
            "approval, or AI runs within limits the customer sets.",
            "Built approval gates and guardrails so consequential actions (bookings, prices, contract terms, invoices, "
            "payments) stop for a named approver, with an audit trail of what ran, who approved it and when; AI never "
            "makes safety or maintenance decisions.",
            "Developed the Python services and n8n workflows behind it: retrieval, multimodal and voice inputs, "
            "structured outputs, webhooks, validation, retries, logging and provider fallback.",
        ],
        "tools": "Python, FastAPI, n8n, REST APIs, webhooks, Azure AI Foundry, OpenAI-compatible APIs, PostgreSQL, Redis",
    },
    {
        "role": "Freelance IT Support Technician, Nigeria",
        "org": "",
        "date": "May 2025 - Sept 2026",
        "bullets": [
            "First point of contact for small businesses and individuals with technical issues; logged problems and "
            "resolved hardware and software faults.",
            "Diagnosed and repaired computers, monitors, printers, mobile phones and peripheral devices.",
            "Installed operating systems, configured standard software, created user accounts and set up new "
            "workstations.",
            "Fixed cloud storage problems, moved client files to the cloud, diagnosed internet and local network "
            "faults, and repaired and updated company websites.",
            "Kept accurate records of IT assets, serial numbers and equipment assignments; ordered replacement parts "
            "and prepared IT equipment for despatch.",
        ],
        "tools": "Windows, hardware diagnostics, OS installation, networking, cloud storage, user accounts, asset records",
    },
    {
        "role": "Python Automation Developer, Freelance (paid client work)",
        "org": "",
        "date": "Jan 2023 - Sept 2026",
        "bullets": [
            "Delivered Python tooling to client requirements, including streaming utilities for large text datasets "
            "(filtering, deduplication, splitting).",
            "Built Telegram integrations and async services (aiohttp, PostgreSQL, Redis, Docker) with explicit error "
            "handling, rate limiting and logging.",
            "Developed licensing and key-management components for proprietary Python tools; published reusable "
            "command-line utilities for large text datasets.",
        ],
        "tools": "Python, asyncio, aiohttp, Telegram Bot API, PostgreSQL, Redis, Docker, REST APIs",
    },
]

PROJECTS = [
    {
        "name": "Volyx Lens | Privacy-first cross-platform AI assistant",
        "stack": "JavaScript, Electron, Swift, Azure AI Foundry",
        "bullets": [
            "Built and released (v0.9.0, Apache 2.0) an Electron assistant for macOS, Windows and Linux, combining "
            "selected screen context, separate microphone and meeting-audio transcription, and structured meeting "
            "notes.",
            "Routes requests directly to 9 response and 6 transcription providers, including local Ollama and "
            "whisper.cpp, with fast/smart model tiers, fallback, and bounded, relevance-ranked context (hash and "
            "visual deduplication; local OCR on macOS).",
            "Hardened with a sandboxed renderer, keychain-backed secrets and explicit data-sharing and cost "
            "confirmations; automated tests, secret scanning and cross-platform release CI with checksums and SBOMs.",
            "Source: https://github.com/dk3yyyy/volyx-lens",
        ],
    },
    {
        "name": "Local Review Intelligence | Local RAG and evaluation",
        "stack": "Python, Ollama, ChromaDB, LangChain, Streamlit",
        "bullets": [
            "Built a local-first RAG application for review data: adaptive CSV mapping, content-addressed ChromaDB "
            "storage with reconciled indexing, Streamlit dashboard and installable CLI.",
            "Implemented stable source IDs, validated citations, bounded answer repair and safe abstention; compared "
            "semantic retrieval with BM25 on a versioned 30-case evaluation set.",
            "Source: https://github.com/dk3yyyy/local_AI_agent",
        ],
    },
    {
        "name": "Football Forecasting Lab | Temporal ML evaluation pipeline",
        "stack": "Python, scikit-learn, SciPy, FastAPI, SQLAlchemy, Streamlit",
        "bullets": [
            "Built scrapers, temporal feature engineering, online team ratings with a Poisson goal model "
            "and a regularised logistic outcome classifier, a FastAPI service and a Streamlit dashboard.",
            "Rolling-origin evaluation on 1,520 Premier League matches: 53.03% outcome accuracy against a 55.03% "
            "bookmaker-implied benchmark; reported that the model did not outperform it.",
            "Source: https://github.com/dk3yyyy/football_predictor",
        ],
    },
    {
        "name": "Bug Hunter | AI pull request reviewer (Hacktoberfest 2026)",
        "stack": "Python, Gemini",
        "bullets": [
            "Open-source tool that reviews pull requests for bugs using Gemini or other models and posts structured "
            "reports; built for the GDG Sunderland Hacktoberfest AI Hack Day.",
            "Source: https://github.com/dk3yyyy/bug-hunter",
        ],
    },
]

OPEN_SOURCE_CONTRIBUTIONS = [
    {
        "name": "OpenAI Agents Python SDK #3991",
        "stack": "",
        "bullets": [
            "Pre-response WebSocket server errors now follow the SDK retry policy, with replay safety preserved. "
            "https://github.com/openai/openai-agents-python/pull/3991",
        ],
    },
    {
        "name": "Microsoft Agent Framework #7391",
        "stack": "",
        "bullets": [
            "Stopped excluded tool results re-entering compaction summaries, avoiding extra token use. "
            "https://github.com/microsoft/agent-framework/pull/7391",
        ],
    },
    {
        "name": "Pydantic AI Harness #503, #520",
        "stack": "",
        "bullets": [
            "Code Mode failures surfaced to the model as retries after resetting session state, so agents recover "
            "from lost imports and variables; fixed URL-safe base64 decoding of binary payloads. "
            "https://github.com/pydantic/pydantic-ai-harness/pull/503",
        ],
    },
    {
        "name": "Mellea #1469, #1471",
        "stack": "",
        "bullets": [
            "Stopped Hugging Face generation workers on stream timeout; added OpenTelemetry tracing tests covering "
            "async span timing, context propagation and token usage. "
            "https://github.com/generative-computing/mellea/pull/1471",
        ],
    },
    {
        "name": "FastStream #2961, #2976, #2984 and FastStream FastAPI #2",
        "stack": "",
        "bullets": [
            "FastAPI 0.140 support, Redis consumer-group and AnyIO fixes. "
            "https://github.com/ag2ai/faststream/pull/2984",
        ],
    },
    {
        "name": "Also merged: Apache Arrow Rust #10486, Altair #4089, Calkit #1028",
        "stack": "",
        "bullets": [
            "Nullability validation for ListView children, clearer JupyterChart dependency errors, and scoped "
            "single-item runs. https://github.com/apache/arrow-rs/pull/10486",
        ],
    },
]

EDUCATION = [
    {
        "line": "MSc Artificial Intelligence, Northumbria University | Sept 2026 - Sept 2027 (expected)",
        "detail": "Relevant modules: AI and Digital Technology (KV7003), Programming with Python (KV7008). KV7003 "
        "consultancy proposal for Grainger Market, Newcastle: footfall forecasting and an expert-system discovery "
        "engine to help shoppers find stalls and give smaller traders fair visibility.",
    },
    {
        "line": "BTech Mathematics, Federal University of Technology, Owerri (FUTO), Nigeria | 2016 - 2021",
        "detail": "",
    },
]

CERTIFICATIONS = [
    {"text": "Google AI Professional Certificate, Google / Coursera, Feb 2026", "url": "https://www.coursera.org/account/accomplishments/professional-cert/L1UIFMPUME30"},
    {"text": "Model Context Protocol: Advanced Topics, Anthropic, Mar 2026", "url": "https://verify.skilljar.com/c/fwqra86yief7"},
    {"text": "Scientific Computing with Python, freeCodeCamp, May 2026", "url": "https://www.freecodecamp.org/certification/joshua_nwachinemere/scientific-computing-with-python-v7"},
]

SECTION_HEADINGS = {
    "profile": "PROFILE",
    "skills": "CORE SKILLS",
    "experience": "EXPERIENCE",
    "projects": "SELECTED AI AND ML PROJECTS",
    "contributions": "OPEN-SOURCE CONTRIBUTIONS (13 MERGED PULL REQUESTS, JUL - AUG 2026)",
    "education": "EDUCATION AND CERTIFICATIONS",
}


def configure_docx() -> Any:
    doc = Document()
    section = doc.sections[0]
    section.page_width = Mm(210)
    section.page_height = Mm(297)
    section.top_margin = Inches(0.48)
    section.bottom_margin = Inches(0.48)
    section.left_margin = Inches(0.58)
    section.right_margin = Inches(0.58)
    section.different_first_page_header_footer = True
    header = section.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    header.add_run("Joshua Nwachinemere | AI Engineer").font.size = Pt(8)
    doc.core_properties.title = "Joshua Nwachinemere CV"
    doc.core_properties.author = "Joshua Nwachinemere"
    doc.core_properties.subject = "AI Engineer CV"
    created = modified = datetime.fromtimestamp(BUILD_EPOCH, timezone.utc)
    doc.core_properties.created = created
    doc.core_properties.modified = modified
    normal = doc.styles["Normal"]
    normal.font.name = "Arial"
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Arial")
    normal.font.size = Pt(10.5)
    return doc


def add_hyperlink(paragraph, text: str, url: str) -> None:
    relationship_id = paragraph.part.rels._next_rId
    paragraph.part.rels.add_relationship(RT.HYPERLINK, url, relationship_id, is_external=True)
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), relationship_id)
    run = OxmlElement("w:r")
    run_properties = OxmlElement("w:rPr")
    color = OxmlElement("w:color")
    color.set(qn("w:val"), "1155CC")
    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "single")
    run_properties.extend([color, underline])
    run.append(run_properties)
    text_element = OxmlElement("w:t")
    text_element.text = text
    run.append(text_element)
    hyperlink.append(run)
    paragraph._p.append(hyperlink)


def add_text_with_links(paragraph, text: str) -> None:
    cursor = 0
    for match in URL_PATTERN.finditer(text):
        paragraph.add_run(text[cursor:match.start()])
        url = match.group(0)
        add_hyperlink(paragraph, url, url)
        cursor = match.end()
    paragraph.add_run(text[cursor:])


def add_docx_contact(doc: Document) -> None:
    first = doc.add_paragraph()
    first.alignment = WD_ALIGN_PARAGRAPH.CENTER
    first.paragraph_format.space_after = Pt(0)
    add_hyperlink(first, EMAIL, f"mailto:{EMAIL}")
    first.add_run(f" | {PHONE} | {LOCATION}")

    second = doc.add_paragraph()
    second.alignment = WD_ALIGN_PARAGRAPH.CENTER
    second.paragraph_format.space_after = Pt(0)
    add_hyperlink(second, "github.com/dk3yyyy", GITHUB_URL)
    second.add_run(" | ")
    add_hyperlink(second, "linkedin.com/in/joshua-nwachinemere", LINKEDIN_URL)
    second.add_run(" | ")
    add_hyperlink(second, PORTFOLIO_LABEL, PORTFOLIO_URL)

    third = doc.add_paragraph()
    third.alignment = WD_ALIGN_PARAGRAPH.CENTER
    third.paragraph_format.space_after = Pt(4)
    third.add_run(WORK_RIGHT)


def add_docx_heading(doc: Document, text: str) -> None:
    p = doc.add_paragraph(style="Heading 1")
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(text)
    r.bold = True
    r.font.size = Pt(11.5)


def add_docx_stack(doc: Any, text: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(0)
    if text:
        p.add_run(text).italic = True


def add_docx_bullets(doc: Any, bullets: Sequence[str | dict[str, str]]) -> None:
    numbering = doc.part.numbering_part.element
    if not hasattr(doc, "_cv_bullet_num_id"):
        abstract_ids = [int(x.get(qn("w:abstractNumId"))) for x in numbering.findall(qn("w:abstractNum"))]
        num_ids = [int(x.get(qn("w:numId"))) for x in numbering.findall(qn("w:num"))]
        abstract_id = max(abstract_ids, default=-1) + 1
        num_id = max(num_ids, default=0) + 1
        abstract = OxmlElement("w:abstractNum")
        abstract.set(qn("w:abstractNumId"), str(abstract_id))
        level = OxmlElement("w:lvl"); level.set(qn("w:ilvl"), "0")
        fmt = OxmlElement("w:numFmt"); fmt.set(qn("w:val"), "bullet")
        text = OxmlElement("w:lvlText"); text.set(qn("w:val"), "•")
        level.extend([fmt, text]); abstract.append(level); numbering.append(abstract)
        num = OxmlElement("w:num"); num.set(qn("w:numId"), str(num_id))
        ref = OxmlElement("w:abstractNumId"); ref.set(qn("w:val"), str(abstract_id)); num.append(ref); numbering.append(num)
        doc._cv_bullet_num_id = num_id
    for bullet in bullets:
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.2)
        p.paragraph_format.first_line_indent = Inches(-0.12)
        p.paragraph_format.space_after = Pt(0)
        num_pr = OxmlElement("w:numPr")
        ilvl = OxmlElement("w:ilvl"); ilvl.set(qn("w:val"), "0")
        num_id = OxmlElement("w:numId"); num_id.set(qn("w:val"), str(doc._cv_bullet_num_id))
        num_pr.extend([ilvl, num_id]); p._p.get_or_add_pPr().append(num_pr)
        if isinstance(bullet, dict):
            p.add_run(f"{bullet['text']} | ")
            add_hyperlink(p, "Verify credential", bullet["url"])
        else:
            add_text_with_links(p, bullet)


def update_extended_properties(path: Path) -> None:
    with zipfile.ZipFile(path) as source:
        source_info = {info.filename: info for info in source.infolist()}
        parts = {name: source.read(name) for name in source.namelist()}
    root = ET.fromstring(parts["docProps/app.xml"])
    ns = "http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"
    for tag in ("Pages", "Lines", "Characters", "CharactersWithSpaces"):
        for node in root.findall(f"{{{ns}}}{tag}"):
            root.remove(node)
    document_root = ET.fromstring(parts["word/document.xml"])
    paragraphs = len(document_root.findall(".//{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p"))
    words = sum(len((node.text or "").split()) for node in document_root.findall(".//{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"))
    for tag, value in (("Paragraphs", paragraphs), ("Words", words)):
        node = root.find(f"{{{ns}}}{tag}")
        if node is None:
            node = ET.SubElement(root, f"{{{ns}}}{tag}")
        node.text = str(value)
    parts["docProps/app.xml"] = ET.tostring(root, encoding="utf-8", xml_declaration=True)
    fd, temp = tempfile.mkstemp(suffix=".docx", dir=path.parent); os.close(fd)
    try:
        with zipfile.ZipFile(temp, "w", zipfile.ZIP_DEFLATED) as target:
            for name, data in parts.items():
                original = source_info[name]
                info = zipfile.ZipInfo(name, ZIP_DATE_TIME)
                info.compress_type = zipfile.ZIP_DEFLATED
                info.create_system = original.create_system
                info.external_attr = original.external_attr
                info.internal_attr = original.internal_attr
                target.writestr(info, data)
        os.replace(temp, path)
    finally:
        if os.path.exists(temp): os.unlink(temp)


def add_docx_entry(doc: Any, title: str, subtitle: str, bullets: Sequence[str]) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(0)
    p.add_run(title).bold = True
    add_docx_stack(doc, subtitle)
    add_docx_bullets(doc, bullets)


def build_docx(output_path: Path = DOCX_PATH) -> None:
    doc = configure_docx()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(NAME)
    r.bold = True
    r.font.size = Pt(16)
    p.paragraph_format.space_after = Pt(1)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(HEADLINE)
    r.bold = True
    r.font.size = Pt(10.5)
    p.paragraph_format.space_after = Pt(1)

    add_docx_contact(doc)

    add_docx_heading(doc, SECTION_HEADINGS["profile"])
    p = doc.add_paragraph(SUMMARY)
    p.paragraph_format.space_after = Pt(2)

    add_docx_heading(doc, SECTION_HEADINGS["skills"])
    add_docx_bullets(doc, SKILLS)

    add_docx_heading(doc, SECTION_HEADINGS["experience"])
    for item in EXPERIENCE:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(0)
        p.add_run(item["role"]).bold = True
        p.add_run(f" | {item['date']}").italic = True
        if item["org"]:
            add_docx_stack(doc, item["org"])
        add_docx_bullets(doc, item["bullets"])

    doc.add_page_break()
    add_docx_heading(doc, SECTION_HEADINGS["projects"])
    for project in PROJECTS:
        add_docx_entry(doc, project["name"], project["stack"], project["bullets"])

    add_docx_heading(doc, SECTION_HEADINGS["contributions"])
    for contribution in OPEN_SOURCE_CONTRIBUTIONS:
        add_docx_entry(doc, contribution["name"], contribution["stack"], contribution["bullets"])

    add_docx_heading(doc, SECTION_HEADINGS["education"])
    for item in EDUCATION:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(0)
        p.add_run(item["line"]).bold = True
        if item["detail"]:
            p = doc.add_paragraph(item["detail"])
            p.paragraph_format.space_after = Pt(2)
    add_docx_bullets(doc, CERTIFICATIONS)

    doc.save(output_path)
    update_extended_properties(output_path)


def pdf_styles():
    styles = getSampleStyleSheet()
    return {
        "name": ParagraphStyle("CVName", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=16, leading=18, alignment=TA_CENTER, spaceAfter=2),
        "headline": ParagraphStyle("CVHeadline", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=10.5, leading=12, alignment=TA_CENTER, spaceAfter=2),
        "contact": ParagraphStyle("CVContact", parent=styles["Normal"], fontName="Helvetica", fontSize=8.1, leading=10, alignment=TA_CENTER, spaceAfter=5),
        "section": ParagraphStyle("CVSection", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=11.5, leading=14, textColor=colors.HexColor("#111111"), spaceBefore=7, spaceAfter=3, borderWidth=0, borderPadding=0),
        "closing_section": ParagraphStyle("CVClosingSection", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=12, leading=15, textColor=colors.HexColor("#111111"), spaceBefore=5, spaceAfter=3, borderWidth=0, borderPadding=0),
        "role": ParagraphStyle("CVRole", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=10.4, leading=12.6, spaceBefore=4, spaceAfter=1.5, keepWithNext=True),
        "org": ParagraphStyle("CVOrg", parent=styles["Normal"], fontName="Helvetica-Oblique", fontSize=10, leading=12.5, spaceAfter=1.5, keepWithNext=True),
        "body": ParagraphStyle("CVBody", parent=styles["Normal"], fontName="Helvetica", fontSize=10.1, leading=12.2, spaceAfter=1.8),
        "tools": ParagraphStyle("CVTools", parent=styles["Normal"], fontName="Helvetica", fontSize=9.9, leading=12.5, spaceAfter=5),
        "contribution_role": ParagraphStyle("CVContributionRole", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=10, leading=11.5, spaceBefore=3, spaceAfter=.5),
        "contribution_body": ParagraphStyle("CVContributionBody", parent=styles["Normal"], fontName="Helvetica", fontSize=9.9, leading=11.5, spaceAfter=0.8),
        "credential": ParagraphStyle("CVCredential", parent=styles["Normal"], fontName="Helvetica", fontSize=9.7, leading=11.2, spaceAfter=0),
    }


def bullet_list(lines: Sequence[str | dict[str, str]], style: ParagraphStyle) -> KeepTogether:
    bullet_style = ParagraphStyle(
        f"{style.name}Bullet",
        parent=style,
        leftIndent=10,
        firstLineIndent=-7,
        spaceAfter=1,
    )
    return KeepTogether(
        [Paragraph(
            "- " + (
                f"{line['text']} | <link href=\"{line['url']}\" color=\"#1155CC\">Verify credential</link>"
                if isinstance(line, dict)
                else URL_PATTERN.sub(
                    lambda match: f'<link href="{match.group(0)}" color="#1155CC">{match.group(0)}</link>',
                    line,
                )
            ),
            bullet_style,
        ) for line in lines]
    )


def draw_later_page_header(canvas, document) -> None:
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#444444"))
    canvas.drawRightString(A4[0] - 14 * mm, A4[1] - 8 * mm, "Joshua Nwachinemere | AI Engineer")
    canvas.setStrokeColor(colors.HexColor("#CCCCCC"))
    canvas.line(14 * mm, A4[1] - 10 * mm, A4[0] - 14 * mm, A4[1] - 10 * mm)
    canvas.restoreState()


def build_pdf(output_path: Path = PDF_PATH) -> None:
    styles = pdf_styles()
    contact_markup = (
        f'<link href="mailto:{EMAIL}" color="#1155CC">{EMAIL}</link> | {PHONE} | {LOCATION}<br/>'
        f'<link href="{GITHUB_URL}" color="#1155CC">github.com/dk3yyyy</link> | '
        f'<link href="{LINKEDIN_URL}" color="#1155CC">linkedin.com/in/joshua-nwachinemere</link> | '
        f'<link href="{PORTFOLIO_URL}" color="#1155CC">{PORTFOLIO_LABEL}</link><br/>{WORK_RIGHT}'
    )
    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        leftMargin=12 * mm,
        rightMargin=12 * mm,
        topMargin=11 * mm,
        bottomMargin=8 * mm,
        title="Joshua Nwachinemere CV",
        author="Joshua Nwachinemere",
    )
    story: list[Any] = [
        Paragraph(NAME, styles["name"]),
        Paragraph(HEADLINE, styles["headline"]),
        Paragraph(contact_markup, styles["contact"]),
        Paragraph(SECTION_HEADINGS["profile"], styles["section"]),
        Paragraph(SUMMARY, styles["body"]),
        Paragraph(SECTION_HEADINGS["skills"], styles["section"]),
        bullet_list(SKILLS, styles["body"]),
        Paragraph(SECTION_HEADINGS["experience"], styles["section"]),
    ]
    for item in EXPERIENCE:
        story.append(Paragraph(f"{item['role']} | {item['date']}", styles["role"]))
        if item["org"]:
            story.append(Paragraph(item["org"], styles["org"]))
        story.append(bullet_list(item["bullets"], styles["body"]))

    story.append(PageBreak())
    story.append(Paragraph(SECTION_HEADINGS["projects"], styles["section"]))
    for project in PROJECTS:
        story.append(Paragraph(project["name"], styles["role"]))
        if project["stack"]:
            story.append(Paragraph(project["stack"], styles["org"]))
        story.append(bullet_list(project["bullets"], styles["body"]))

    story.append(Paragraph(SECTION_HEADINGS["contributions"], styles["closing_section"]))
    for contribution in OPEN_SOURCE_CONTRIBUTIONS:
        story.append(Paragraph(contribution["name"], styles["contribution_role"]))
        if contribution["stack"]:
            story.append(Paragraph(contribution["stack"], styles["org"]))
        story.append(bullet_list(contribution["bullets"], styles["contribution_body"]))

    story.append(Paragraph(SECTION_HEADINGS["education"], styles["closing_section"]))
    for item in EDUCATION:
        story.append(Paragraph(f"<b>{item['line']}</b>", styles["credential"]))
        if item["detail"]:
            story.append(Paragraph(item["detail"], styles["credential"]))
    story.append(bullet_list(CERTIFICATIONS, styles["credential"]))

    doc.build(story, onLaterPages=draw_later_page_header)


if __name__ == "__main__":
    build_docx()
    build_pdf()
    print(DOCX_PATH)
    print(PDF_PATH)
