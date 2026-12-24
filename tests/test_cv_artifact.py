import importlib.util
import re
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest import mock
import xml.etree.ElementTree as ET

from docx import Document
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
DOCX = ROOT / "public/Joshua_Nwachinemere_CV.docx"
PDF = ROOT / "public/Joshua_Nwachinemere_CV.pdf"
BUILD_CV_SPEC = importlib.util.spec_from_file_location("build_cv", ROOT / "scripts/build_cv.py")
if BUILD_CV_SPEC is None or BUILD_CV_SPEC.loader is None:
    raise RuntimeError("Unable to load scripts/build_cv.py")
BUILD_CV = importlib.util.module_from_spec(BUILD_CV_SPEC)
BUILD_CV_SPEC.loader.exec_module(BUILD_CV)
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
EXPECTED_HEADINGS = [
    "PROFILE", "CORE SKILLS", "EXPERIENCE", "SELECTED AI AND ML PROJECTS",
    "OPEN-SOURCE CONTRIBUTIONS (13 MERGED PULL REQUESTS, JUL - AUG 2026)",
    "EDUCATION AND CERTIFICATIONS",
]

EXPECTED_CREDENTIALS = [
    ("Claude Code in Action, Anthropic, Mar 2026", "https://verify.skilljar.com/c/7oike5at9evh"),
    ("AI Fluency: Framework & Foundations, Anthropic, Mar 2026", None),
    ("Model Context Protocol: Advanced Topics, Anthropic, Mar 2026", "https://verify.skilljar.com/c/fwqra86yief7"),
    ("Introduction to Model Context Protocol, Anthropic, Apr 2026", "https://verify.skilljar.com/c/aunpkvm7t7f6"),
    ("Google AI Professional Certificate, Google / Coursera, Feb 2026", "https://www.coursera.org/account/accomplishments/professional-cert/L1UIFMPUME30"),
    ("Scientific Computing with Python, freeCodeCamp, May 2026", "https://www.freecodecamp.org/certification/joshua_nwachinemere/scientific-computing-with-python-v7"),
]
EXPECTED_EMAIL = "joshua0nwachinemere@gmail.com"
RETIRED_EMAIL = "josh0victor@outlook.com"
EXPECTED_FOOTBALL_PROJECT = "Football Forecasting Lab | Temporal ML evaluation pipeline"
RETIRED_FOOTBALL_PROJECT = "Football Predictor | Experimental ML Pipeline"
EXPECTED_LOCAL_AI_PROJECT = "Local Review Intelligence | Local RAG and evaluation"
RETIRED_MULTIPLAYER_PROJECT = "Noughtline | Real-Time Multiplayer System"
RETIRED_AVAILABILITY_COPY = "Open to AI Engineer and ML Engineer opportunities."
RETIRED_GOOGLE_CREDENTIAL = "Google AI Specialization"
RETIRED_EXPERIENCE_HEADING = "INDEPENDENT PRODUCT & ENGINEERING WORK"
RETIRED_GENERIC_EXPERIENCE = "AI, Backend & Automation Projects"
RETIRED_FOOTBALL_INTERPRETATION = "showing signal"
RETIRED_PRESENT_DATES = ["Nov 2025 - Present", "Jan 2023 - Present", "- Present"]
EXPECTED_CONTRIBUTIONS = [
    ("OpenAI Agents Python SDK #3991", "https://github.com/openai/openai-agents-python/pull/3991"),
    ("Microsoft Agent Framework #7391", "https://github.com/microsoft/agent-framework/pull/7391"),
    ("Pydantic AI Harness #503, #520", "https://github.com/pydantic/pydantic-ai-harness/pull/503"),
    ("Mellea #1469, #1471", "https://github.com/generative-computing/mellea/pull/1471"),
    ("FastStream #2961, #2976, #2984 and FastStream FastAPI #2", "https://github.com/ag2ai/faststream/pull/2984"),
    ("Also merged: Apache Arrow Rust #10486, Altair #4089, Calkit #1028", "https://github.com/apache/arrow-rs/pull/10486"),
]
EXPECTED_HYPERLINKS = 19


def xml_part(name):
    with zipfile.ZipFile(DOCX) as archive:
        return ET.fromstring(archive.read(name))


def doc_text(root):
    return " ".join(node.text or "" for node in root.findall(f".//{W}t"))


def pdf_text():
    return "\n".join(page.extract_text() or "" for page in PdfReader(str(PDF)).pages)


def normalized(text):
    return re.sub(r"\s+", " ", text)


class CvArtifactTests(unittest.TestCase):
    def test_contact_email_is_current_and_clickable_in_both_artifacts(self):
        root = xml_part("word/document.xml")
        docx_text = doc_text(root)
        with zipfile.ZipFile(DOCX) as archive:
            rels = archive.read("word/_rels/document.xml.rels").decode()
        self.assertIn(EXPECTED_EMAIL, docx_text)
        self.assertNotIn(RETIRED_EMAIL, docx_text)
        self.assertIn(f"mailto:{EXPECTED_EMAIL}", rels)
        self.assertNotIn(RETIRED_EMAIL, rels)

        reader = PdfReader(str(PDF))
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
        pdf_uris = []
        for page in reader.pages:
            for annotation in page.get("/Annots", []):
                action = annotation.get_object().get("/A")
                if action and action.get("/URI"):
                    pdf_uris.append(str(action.get("/URI")))
        self.assertIn(EXPECTED_EMAIL, text)
        self.assertNotIn(RETIRED_EMAIL, text)
        self.assertIn(f"mailto:{EXPECTED_EMAIL}", pdf_uris)
        self.assertFalse(any(RETIRED_EMAIL in uri for uri in pdf_uris))

    def test_header_states_location_and_work_right_once(self):
        for text in (doc_text(xml_part("word/document.xml")), pdf_text()):
            body = normalized(text)
            self.assertEqual(body.count("Newcastle upon Tyne"), 1)
            self.assertEqual(body.count("Right to work in the UK: Student visa"), 1)
            self.assertNotIn("Washington", body)

    def test_football_project_uses_capability_first_title_in_both_artifacts(self):
        for artifact_text in (doc_text(xml_part("word/document.xml")), pdf_text()):
            self.assertIn(EXPECTED_FOOTBALL_PROJECT, normalized(artifact_text))
            self.assertNotIn(RETIRED_FOOTBALL_PROJECT, artifact_text)

    def test_local_ai_project_replaces_less_relevant_multiplayer_project(self):
        for artifact_text in (doc_text(xml_part("word/document.xml")), pdf_text()):
            self.assertIn(EXPECTED_LOCAL_AI_PROJECT, artifact_text)
            self.assertNotIn(RETIRED_MULTIPLAYER_PROJECT, artifact_text)

    def test_profile_leads_with_evidence_instead_of_generic_availability(self):
        for artifact_text in (doc_text(xml_part("word/document.xml")), pdf_text()):
            body = normalized(artifact_text)
            self.assertNotIn(RETIRED_AVAILABILITY_COPY, body)
            self.assertIn("13 pull requests merged into projects including the OpenAI Agents SDK and Microsoft Agent Framework", body)

    def test_every_contribution_names_its_repository_and_link(self):
        docx_text = normalized(doc_text(xml_part("word/document.xml")))
        text = normalized(pdf_text())
        with zipfile.ZipFile(DOCX) as archive:
            rels = archive.read("word/_rels/document.xml.rels").decode()
        for name, url in EXPECTED_CONTRIBUTIONS:
            self.assertIn(name, docx_text)
            self.assertIn(name, text)
            self.assertIn(url, rels)
        self.assertIn("13 MERGED PULL REQUESTS", docx_text)

    def test_page_one_holds_history_and_page_two_holds_projects(self):
        reader = PdfReader(str(PDF))
        page_one = normalized(reader.pages[0].extract_text() or "")
        page_two = normalized(reader.pages[1].extract_text() or "")
        self.assertIn("EXPERIENCE", page_one)
        self.assertIn("Founder, VolyxAI", page_one)
        self.assertNotIn("SELECTED AI AND ML PROJECTS", page_one)
        self.assertIn("SELECTED AI AND ML PROJECTS", page_two)
        self.assertIn(EXPECTED_LOCAL_AI_PROJECT, page_two)
        self.assertIn("EDUCATION AND CERTIFICATIONS", page_two)

    def test_docx_has_one_explicit_page_break_before_the_projects(self):
        root = xml_part("word/document.xml")
        paragraphs = root.findall(f".//{W}body/{W}p")
        headings = [
            index for index, paragraph in enumerate(paragraphs)
            if "".join(paragraph.itertext()).strip() == "SELECTED AI AND ML PROJECTS"
        ]
        self.assertEqual(len(headings), 1)
        page_breaks = [
            index for index, paragraph in enumerate(paragraphs)
            if paragraph.find(f".//{W}br[@{W}type='page']") is not None
        ]
        self.assertEqual(page_breaks, [headings[0] - 1])

    def test_docx_page_break_survives_project_reordering(self):
        reordered = list(reversed(BUILD_CV.PROJECTS))
        with tempfile.TemporaryDirectory() as directory, mock.patch.object(BUILD_CV, "PROJECTS", reordered):
            output = Path(directory) / "reordered.docx"
            BUILD_CV.build_docx(output)
            with zipfile.ZipFile(output) as archive:
                root = ET.fromstring(archive.read("word/document.xml"))
        paragraphs = root.findall(f".//{W}body/{W}p")
        headings = [
            index for index, paragraph in enumerate(paragraphs)
            if "".join(paragraph.itertext()).strip() == "SELECTED AI AND ML PROJECTS"
        ]
        page_breaks = [
            index for index, paragraph in enumerate(paragraphs)
            if paragraph.find(f".//{W}br[@{W}type='page']") is not None
        ]
        self.assertEqual(len(page_breaks), 1)
        self.assertEqual(page_breaks[0], headings[0] - 1)

    def test_docx_accepts_an_entry_with_no_stack_text(self):
        project = {**BUILD_CV.PROJECTS[0], "stack": ""}
        with tempfile.TemporaryDirectory() as directory, mock.patch.object(BUILD_CV, "PROJECTS", [project]):
            output = Path(directory) / "empty-stack.docx"
            BUILD_CV.build_docx(output)
            self.assertTrue(output.is_file())

    def test_sections_and_roles_state_ended_roles_in_plain_words(self):
        for artifact_text in (doc_text(xml_part("word/document.xml")), pdf_text()):
            body = normalized(artifact_text)
            self.assertIn("EXPERIENCE", body)
            self.assertIn("Founder, VolyxAI", body)
            self.assertIn("Technical Support Engineer, Nigeria", body)
            self.assertNotIn(RETIRED_EXPERIENCE_HEADING, body)
            self.assertNotIn(RETIRED_GENERIC_EXPERIENCE, body)
            for retired in RETIRED_PRESENT_DATES:
                self.assertNotIn(retired, body)

    def test_paid_freelance_work_is_preserved_from_2023(self):
        for artifact_text in (doc_text(xml_part("word/document.xml")), pdf_text()):
            body = normalized(artifact_text)
            self.assertIn("Python Automation Developer", body)
            self.assertIn("Jan 2023 - Sept 2026", body)
            self.assertIn("streaming utilities for large text datasets", body)
            self.assertIn("(filtering, deduplication, splitting)", body)
            self.assertIn("Telegram bots and integrations", body)
            self.assertIn("async API services (aiohttp, PostgreSQL, Redis, Docker)", body)
            self.assertIn("explicit error handling, rate limiting and logging", body)
            self.assertIn("licensing and key-management components", body)
            self.assertNotIn("combo-splitter and combosorter", body)
            self.assertNotIn("Jan 2021 - Present", body)

    def test_project_and_education_order_prioritises_current_relevance(self):
        for artifact_text in (doc_text(xml_part("word/document.xml")), pdf_text()):
            body = normalized(artifact_text)
            self.assertLess(body.index("Volyx Lens"), body.index(EXPECTED_LOCAL_AI_PROJECT))
            self.assertLess(body.index(EXPECTED_LOCAL_AI_PROJECT), body.index(EXPECTED_FOOTBALL_PROJECT))
            self.assertLess(body.index("MSc Artificial Intelligence"), body.index("BTech Mathematics"))

    def test_football_result_is_descriptive_not_interpretive(self):
        for artifact_text in (doc_text(xml_part("word/document.xml")), pdf_text()):
            body = normalized(artifact_text)
            self.assertNotIn(RETIRED_FOOTBALL_INTERPRETATION, body)
            self.assertIn("reported that the model did not beat the closing odds", body)

    def test_major_sections_use_heading_one_outline_semantics(self):
        root = xml_part("word/document.xml")
        found = {}
        for paragraph in root.findall(f".//{W}p"):
            text = "".join(paragraph.itertext()).strip()
            if text in EXPECTED_HEADINGS:
                ppr = paragraph.find(f"{W}pPr")
                style = ppr.find(f"{W}pStyle") if ppr is not None else None
                found[text] = style.get(f"{W}val") if style is not None else None
        self.assertEqual(set(found), set(EXPECTED_HEADINGS))
        self.assertTrue(all(style == "Heading1" for style in found.values()), found)

    def test_bullets_use_native_numbering(self):
        root = xml_part("word/document.xml")
        numbered = root.findall(f".//{W}pPr/{W}numPr")
        self.assertGreaterEqual(len(numbered), 25)

    def test_numbering_ids_are_unique_and_resolve(self):
        numbering = xml_part("word/numbering.xml")
        abstracts = numbering.findall(f"{W}abstractNum")
        nums = numbering.findall(f"{W}num")
        abstract_ids = [a.get(f"{W}abstractNumId") for a in abstracts]
        num_ids = [n.get(f"{W}numId") for n in nums]
        self.assertEqual(len(abstract_ids), len(set(abstract_ids)))
        self.assertEqual(len(num_ids), len(set(num_ids)))
        definitions = set(abstract_ids)
        refs = [n.find(f"{W}abstractNumId").get(f"{W}val") for n in nums]
        self.assertTrue(all(ref in definitions for ref in refs))
        document = xml_part("word/document.xml")
        paragraph_ids = [n.find(f"{W}numId").get(f"{W}val") for n in document.findall(f".//{W}pPr/{W}numPr")]
        self.assertTrue(paragraph_ids)
        self.assertTrue(all(pid in set(num_ids) for pid in paragraph_ids))

    def test_core_metadata_is_deliberate_and_not_template_date(self):
        root = xml_part("docProps/core.xml")
        values = {child.tag.rsplit("}", 1)[-1]: child.text for child in root}
        self.assertEqual(values["title"], "Joshua Nwachinemere CV")
        self.assertEqual(values["subject"], "AI Engineer CV")
        self.assertEqual(values["creator"], "Joshua Nwachinemere")
        self.assertNotEqual(values["created"], "2013-12-23T23:15:00Z")
        self.assertNotEqual(values["modified"], "2013-12-23T23:15:00Z")

    def test_extended_metadata_matches_defined_extracted_text_count(self):
        app = xml_part("docProps/app.xml")
        tags = {child.tag.rsplit("}", 1)[-1]: child.text for child in app}
        self.assertNotIn("Pages", tags)
        document = xml_part("word/document.xml")
        self.assertEqual(int(tags["Words"]), len(doc_text(document).split()))
        self.assertGreater(int(tags["Paragraphs"]), 0)

    def test_links_and_headline_facts_survive(self):
        with zipfile.ZipFile(DOCX) as archive:
            document = archive.read("word/document.xml").decode()
            document_root = ET.fromstring(archive.read("word/document.xml"))
            rels = archive.read("word/_rels/document.xml.rels").decode()
            relationships = ET.fromstring(archive.read("word/_rels/document.xml.rels"))
        hyperlinks = document_root.findall(f".//{W}hyperlink")
        referenced_relationships = {node.get(f"{R}id") for node in hyperlinks}
        external = [r for r in relationships if r.get("TargetMode") == "External"]
        external_relationships = {relationship.get("Id") for relationship in external}
        self.assertEqual(document.count("<w:hyperlink"), EXPECTED_HYPERLINKS)
        self.assertEqual(external_relationships, referenced_relationships)
        self.assertTrue(all(r.get("Target", "").startswith(("http://", "https://", "mailto:")) for r in external))
        for url in [
            "openai-agents-python/pull/3991",
            "microsoft/agent-framework/pull/7391",
            "pydantic-ai-harness/pull/503",
            "mellea/pull/1471",
            "faststream/pull/2984",
            "arrow-rs/pull/10486",
            "football_predictor",
            "local_AI_agent",
            "volyx-lens",
            "bug-hunter",
        ]:
            self.assertIn(url, rels)
        doc = Document(DOCX)
        text = "\n".join(p.text for p in doc.paragraphs)
        self.assertLess(text.index("PROFILE"), text.index("CORE SKILLS"))
        self.assertLess(text.index("CORE SKILLS"), text.index("EXPERIENCE"))
        self.assertLess(text.index("EXPERIENCE"), text.index("SELECTED AI AND ML PROJECTS"))
        for fact in ["51.60%", "0.997", "0.978", "1,752", "0.923", "0.980", "0.96", "0.84", "v0.9.0"]:
            self.assertIn(fact, text)

    def test_selected_credentials_are_named_dated_and_verifiable(self):
        root = xml_part("word/document.xml")
        text = doc_text(root)
        paragraphs = ["".join(paragraph.itertext()).strip() for paragraph in root.findall(f".//{W}p")]
        with zipfile.ZipFile(DOCX) as archive:
            rels = archive.read("word/_rels/document.xml.rels").decode()
        expected_verified = [f"{label} | Verify credential" for label, url in EXPECTED_CREDENTIALS if url]
        self.assertEqual(len([p for p in paragraphs if p.endswith("Verify credential")]), len(expected_verified))
        self.assertEqual([p for p in paragraphs if p.endswith("Verify credential")], expected_verified)
        self.assertEqual(text.count("Verify credential"), len(expected_verified))
        for label, url in EXPECTED_CREDENTIALS:
            self.assertIn(label, text)
            if url:
                self.assertIn(url, rels)
        for excluded in [RETIRED_GOOGLE_CREDENTIAL, "Google Cybersecurity Professional Certificate"]:
            self.assertNotIn(excluded, text)

    def test_rebuilds_are_byte_reproducible(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            first_docx = output / "first.docx"
            second_docx = output / "second.docx"
            first_pdf = output / "first.pdf"
            second_pdf = output / "second.pdf"
            BUILD_CV.build_docx(first_docx)
            BUILD_CV.build_docx(second_docx)
            BUILD_CV.build_pdf(first_pdf)
            BUILD_CV.build_pdf(second_pdf)
            self.assertEqual(first_docx.read_bytes(), second_docx.read_bytes())
            self.assertEqual(first_pdf.read_bytes(), second_pdf.read_bytes())

    def test_pdf_is_exactly_two_pages_with_extractable_text(self):
        reader = PdfReader(str(PDF))
        self.assertEqual(len(reader.pages), 2)
        text = normalized("\n".join(page.extract_text() or "" for page in reader.pages))
        for expected in [
            "JOSHUA NWACHINEMERE",
            "AI Engineer | Agents, RAG & LLM Evaluation",
            "PROFILE",
            "CORE SKILLS",
            "EXPERIENCE",
            "SELECTED AI AND ML PROJECTS",
            "OPEN-SOURCE CONTRIBUTIONS (13 MERGED PULL REQUESTS, JUL - AUG 2026)",
            "OpenAI Agents Python SDK #3991",
            "Microsoft Agent Framework #7391",
            "EDUCATION AND CERTIFICATIONS",
            "MSc Artificial Intelligence, Northumbria University | Sept 2026 - Sept 2027 (expected)",
            "Claude Code in Action, Anthropic, Mar 2026",
            "AI Fluency: Framework & Foundations, Anthropic, Mar 2026",
            "Introduction to Model Context Protocol, Anthropic, Apr 2026",
            "Google AI Professional Certificate, Google / Coursera, Feb 2026",
        ]:
            self.assertIn(expected, text)

    def test_forbidden_whole_words_absent(self):
        text = doc_text(xml_part("word/document.xml"))
        for word in ["CAC"]:
            self.assertIsNone(re.search(rf"\b{word}\b", text))


if __name__ == "__main__":
    unittest.main()
