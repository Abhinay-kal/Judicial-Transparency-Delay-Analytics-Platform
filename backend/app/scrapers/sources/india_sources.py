from __future__ import annotations

import logging
import re
from datetime import date, datetime
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from app.ingestion.source_specs import GENERIC_HTML_SOURCE_SPECS
from app.scrapers.base import BaseScraper
from app.utils.pdf_parser import extract_pdf_text

logger = logging.getLogger(__name__)

# Matches Indian court/tribunal case numbers such as:
#   W.P.(C) 1001/2024, CRL.A. 45/2025, Comp App (AT) (CH) (Ins) No. 660/2026,
#   SLP(C) No. 1234/2025, O.A. 12/2024, C.A. 89/2023
_CASE_NUMBER_RE = re.compile(
    r"("
    r"(?:\b(?:W\.?P\.?(?:\s*\([A-Za-z.]+\))?|CRL\.?[A-Z.]*|C\.?A\.?|S\.?L\.?P\.?(?:\s*\([A-Za-z.]+\))?|"
    r"T\.?P\.?(?:\s*\([A-Za-z.]+\))?|C\.?P\.?(?:\s*\([A-Za-z.]+\))?|"
    r"O\.?A\.?|M\.?A\.?|I\.?A\.?(?:\s*\([A-Za-z.]+\))?|T\.?A\.?|F\.?A\.?O\.?|R\.?F\.?A\.?|C\.?S\.?(?:\s*\([A-Za-z.]+\))?|"
    r"ARB\.?\s*P\.?|BAIL\s+APPLN\.?|CONT\.?\s*CAS|MAT\.?\s*APP|"
    r"Company\s+Petition(?:\s*\([A-Za-z.]+\))*|"
    r"Comp(?:any)?\.?\s*App(?:eal)?(?:\s*\([A-Za-z]+\)){1,4}|"
    r"Contempt\s+Case(?:\s*\([A-Za-z]+\))*)|\((?:IB|PB)\))"
    r"[\s.\-]*(?:No\.?\s*)?\d{1,6}(?:\s*\([A-Za-z]+\))?\s*/\s*(?:19|20)\d{2}"
    r")\b",
    re.IGNORECASE,
)

_YEAR_SUFFIX_RE = re.compile(r"/\s*((?:19|20)\d{2})\b")
_JUNK_PHRASES = (
    "skip to main content",
    "screen reader",
    "photo gallery",
    "copyright policy",
    "important links",
    "menu link",
    "old website",
    "unique visitors",
    "last updated on",
)


def _extract_year(text: str) -> int:
    match = _YEAR_SUFFIX_RE.search(text)
    if match:
        year = int(match.group(1))
        if 1950 <= year <= date.today().year + 1:
            return year
    return date.today().year


def _is_valid_case_number(text: str) -> bool:
    """Return True only if *text* looks like a real court/tribunal case number."""
    if not text:
        return False
    lowered = text.lower()
    if any(junk in lowered for junk in _JUNK_PHRASES):
        return False
    return bool(_CASE_NUMBER_RE.search(text))


def _extract_case_number(text: str) -> str | None:
    """Extract the normalized case number token from *text*, or None if invalid."""
    if not text:
        return None
    lowered = text.lower()
    if any(junk in lowered for junk in _JUNK_PHRASES):
        return None
    match = _CASE_NUMBER_RE.search(text)
    if not match:
        return None
    return re.sub(r"\s+", " ", match.group(1)).strip()[:120]


def _to_class_name(source_name: str) -> str:
    parts = [p for p in source_name.split("_") if p]
    return "".join(part.capitalize() for part in parts) + "Scraper"


def _build_generic_scraper(spec: dict[str, str | int]):
    source_name = str(spec["source_name"])
    base_url = str(spec["base_url"])
    court_name = str(spec["court_name"])
    court_level = str(spec["court_level"])
    state = str(spec["state"])

    class GenericHtmlSourceScraper(BaseScraper):
        source_name = "generic_html"
        _base_url = ""
        _court_name = ""
        _court_level = "high"
        _state = "Unknown"

        def run(self) -> list[tuple]:
            output: list[tuple] = []
            try:
                raw = self.fetch_url(self._base_url)
                logger.info("[%s] fetched %s", self.source_name, self._base_url)
                records = self.parse(raw)
                for record in records:
                    output.append((raw, record))
                logger.info("[%s] parsed %d valid records", self.source_name, len(records))
            except TimeoutError:
                logger.warning("[%s] timeout fetching %s", self.source_name, self._base_url)
            except Exception as exc:
                logger.error("[%s] fetch/parse error: %s", self.source_name, exc)
            return output

        def parse(self, raw):
            try:
                soup = BeautifulSoup(raw.content, "lxml")
                records: list[dict] = []
                seen: set[str] = set()

                candidate_nodes = soup.find_all(["tr", "li", "td", "a"])
                for node in candidate_nodes:
                    text = node.get_text(" ", strip=True)
                    case_num = _extract_case_number(text)
                    if not case_num or case_num in seen:
                        continue
                    seen.add(case_num)
                    records.append(
                        {
                            "case_number": case_num,
                            "filing_year": _extract_year(case_num),
                            "hearing_date": str(date.today()),
                            "raw_bench_string": text[:120],
                            "raw_outcome_text": "",
                            "court_name": self._court_name,
                            "court_level": self._court_level,
                            "state": self._state,
                            "source_url": raw.url,
                        }
                    )
                    if len(records) >= 40:
                        break

                return records
            except Exception as exc:
                logger.warning("[%s] parse error: %s", self.source_name, exc)
                return []

    GenericHtmlSourceScraper.source_name = source_name
    GenericHtmlSourceScraper._base_url = base_url
    GenericHtmlSourceScraper._court_name = court_name
    GenericHtmlSourceScraper._court_level = court_level
    GenericHtmlSourceScraper._state = state
    GenericHtmlSourceScraper.__name__ = _to_class_name(source_name)
    return GenericHtmlSourceScraper


def _parse_causelist_date(text: str) -> date:
    m = re.search(r"(?:DATED|DATE)\s*:?\s*(\d{2}[.-]\d{2}[.-]\d{4})", text, re.IGNORECASE)
    if m:
        raw_date = m.group(1).replace("-", ".")
        try:
            return datetime.strptime(raw_date, "%d.%m.%Y").date()
        except ValueError:
            pass
    return date.today()


def _parse_causelist_bench(text: str, default_bench: str) -> str:
    m = re.search(
        r"In the Court of\s+(.+?)(?:\n\s*Note:|\n\s*For Admission)",
        text,
        re.IGNORECASE | re.DOTALL,
    )
    if m:
        return re.sub(r"\s+", " ", m.group(1)).strip()[:180]
    hon_lines = [
        line.strip()
        for line in text.splitlines()[:25]
        if "hon'ble" in line.lower() or "hon’ble" in line.lower()
    ]
    if hon_lines:
        return "; ".join(hon_lines)[:180]
    return default_bench


def extract_causelist_pdf_records(
    pdf_bytes: bytes,
    *,
    source_url: str,
    court_name: str,
    court_level: str,
    state: str,
    default_bench: str,
    max_records: int = 40,
    seen: set[str] | None = None,
) -> list[dict]:
    """Extract validated case records from a court/tribunal cause-list PDF."""
    text = extract_pdf_text(pdf_bytes)
    if not text:
        return []

    seen_cases = seen if seen is not None else set()
    hearing_date = _parse_causelist_date(text)
    bench = _parse_causelist_bench(text, default_bench)
    normalized_text = re.sub(r"\s+", " ", text)

    records: list[dict] = []
    for match in _CASE_NUMBER_RE.finditer(normalized_text):
        case_num = re.sub(r"\s+", " ", match.group(1)).strip()[:120]
        if case_num in seen_cases:
            continue
        seen_cases.add(case_num)
        records.append(
            {
                "case_number": case_num,
                "filing_year": _extract_year(case_num),
                "hearing_date": str(hearing_date),
                "raw_bench_string": bench,
                "raw_outcome_text": "",
                "court_name": court_name,
                "court_level": court_level,
                "state": state,
                "source_url": source_url,
            }
        )
        if len(records) >= max_records:
            break
    return records


class TribunalNclatScraper(BaseScraper):
    """Dedicated cause-list PDF scraper for NCLAT (https://nclat.nic.in/daily-cause-list)."""

    source_name = "tribunal_nclat"
    _cause_list_url = "https://nclat.nic.in/daily-cause-list"
    _court_name = "National Company Law Appellate Tribunal"
    _court_level = "tribunal"
    _state = "National"

    def parse(self, raw) -> list[dict]:
        """Parse NCLAT daily cause-list page and its latest cause-list PDFs."""
        records: list[dict] = []
        seen: set[str] = set()

        cause_list_raw = raw
        if "daily-cause-list" not in (raw.url or ""):
            try:
                cause_list_raw = self.fetch_url(self._cause_list_url)
            except Exception as exc:
                logger.warning("[tribunal_nclat] failed to fetch %s: %s", self._cause_list_url, exc)

        soup = BeautifulSoup(cause_list_raw.content, "lxml")
        pdf_urls: list[str] = []
        for a in soup.find_all("a", href=True):
            href = a["href"].strip()
            if ".pdf" in href.lower():
                full_url = urljoin("https://nclat.nic.in/", href)
                if full_url not in pdf_urls:
                    pdf_urls.append(full_url)

        for pdf_url in pdf_urls[:2]:
            try:
                pdf_raw = self.fetch_url(pdf_url)
            except Exception as exc:
                logger.warning("[tribunal_nclat] failed PDF %s: %s", pdf_url, exc)
                continue

            records.extend(
                extract_causelist_pdf_records(
                    pdf_raw.content,
                    source_url=pdf_url,
                    court_name=self._court_name,
                    court_level=self._court_level,
                    state=self._state,
                    default_bench="NCLAT Bench",
                    max_records=40 - len(records),
                    seen=seen,
                )
            )
            if len(records) >= 40:
                break

        return records


class TribunalNcltScraper(BaseScraper):
    """Dedicated cause-list PDF scraper for NCLT (https://nclt.gov.in/all-cause-list)."""

    source_name = "tribunal_nclt"
    _cause_list_url = "https://nclt.gov.in/all-cause-list"
    _court_name = "National Company Law Tribunal"
    _court_level = "tribunal"
    _state = "National"

    def parse(self, raw) -> list[dict]:
        """Parse NCLT all-cause-list page and its latest cause-list PDFs."""
        records: list[dict] = []
        seen: set[str] = set()

        cause_list_raw = raw
        if "all-cause-list" not in (raw.url or ""):
            try:
                cause_list_raw = self.fetch_url(self._cause_list_url)
            except Exception as exc:
                logger.warning("[tribunal_nclt] failed to fetch %s: %s", self._cause_list_url, exc)

        soup = BeautifulSoup(cause_list_raw.content, "lxml")
        pdf_urls: list[str] = []
        for a in soup.find_all("a", href=True):
            href = a["href"].strip()
            lowered = href.lower()
            if ".pdf" in lowered and ("pdf_cause_list" in lowered or "cause" in lowered):
                full_url = urljoin("https://nclt.gov.in/", href)
                if full_url not in pdf_urls:
                    pdf_urls.append(full_url)

        for pdf_url in pdf_urls[:2]:
            try:
                pdf_raw = self.fetch_url(pdf_url)
            except Exception as exc:
                logger.warning("[tribunal_nclt] failed PDF %s: %s", pdf_url, exc)
                continue

            records.extend(
                extract_causelist_pdf_records(
                    pdf_raw.content,
                    source_url=pdf_url,
                    court_name=self._court_name,
                    court_level=self._court_level,
                    state=self._state,
                    default_bench="NCLT Bench",
                    max_records=40 - len(records),
                    seen=seen,
                )
            )
            if len(records) >= 40:
                break

        return records


class HighCourtDelhiScraper(BaseScraper):
    """Dedicated scraper for Delhi High Court display board, daily orders, and homepage orders."""

    source_name = "high_court_delhi"
    _display_board_url = "https://delhihighcourt.nic.in/app/physical-display-board"
    _daily_orders_url = "https://delhihighcourt.nic.in/app/"
    _court_name = "Delhi High Court"
    _court_level = "high"
    _state = "Delhi"

    def parse(self, raw) -> list[dict]:
        records: list[dict] = []
        seen: set[str] = set()

        # 1. Check live display board and daily orders endpoints
        for endpoint in (self._display_board_url, self._daily_orders_url):
            try:
                ep_raw = self.fetch_url(endpoint)
                soup = BeautifulSoup(ep_raw.content, "lxml")
                for tr in soup.find_all("tr"):
                    cells = [td.get_text(" ", strip=True) for td in tr.find_all("td")]
                    if not cells:
                        continue
                    row_text = " ".join(cells)
                    case_num = _extract_case_number(row_text)
                    if not case_num or case_num in seen:
                        continue
                    seen.add(case_num)
                    bench = cells[2][:180] if len(cells) >= 3 else "Delhi High Court Bench"
                    records.append(
                        {
                            "case_number": case_num,
                            "filing_year": _extract_year(case_num),
                            "hearing_date": str(date.today()),
                            "raw_bench_string": bench,
                            "raw_outcome_text": "",
                            "court_name": self._court_name,
                            "court_level": self._court_level,
                            "state": self._state,
                            "source_url": endpoint,
                        }
                    )
            except Exception as exc:
                logger.warning("[high_court_delhi] failed endpoint %s: %s", endpoint, exc)

        # 2. Extract any real case/order links from the homepage payload
        home_soup = BeautifulSoup(raw.content, "lxml")
        for a in home_soup.find_all("a", href=True):
            text = a.get_text(" ", strip=True)
            href = a["href"].strip()
            case_num = _extract_case_number(text)
            if not case_num:
                # Match PDF filenames like /files/2026-07/33673_2026_1_12_72183_order_24-jul-2026.pdf
                m = re.search(r"/(\d+)_((?:19|20)\d{2})_[^/]*order[^/]*\.pdf", href, re.IGNORECASE)
                if m:
                    case_num = f"DHC-Order {m.group(1)}/{m.group(2)}"
            if not case_num or case_num in seen:
                continue
            seen.add(case_num)
            records.append(
                {
                    "case_number": case_num,
                    "filing_year": _extract_year(case_num),
                    "hearing_date": str(date.today()),
                    "raw_bench_string": text[:180] or "Delhi High Court",
                    "raw_outcome_text": "",
                    "court_name": self._court_name,
                    "court_level": self._court_level,
                    "state": self._state,
                    "source_url": urljoin("https://delhihighcourt.nic.in/", href),
                }
            )
            if len(records) >= 40:
                break

        return records


INDIA_SOURCE_SCRAPERS: dict[str, type[BaseScraper]] = {
    str(spec["source_name"]): _build_generic_scraper(spec) for spec in GENERIC_HTML_SOURCE_SPECS
}
INDIA_SOURCE_SCRAPERS["tribunal_nclat"] = TribunalNclatScraper
INDIA_SOURCE_SCRAPERS["tribunal_nclt"] = TribunalNcltScraper
INDIA_SOURCE_SCRAPERS["high_court_delhi"] = HighCourtDelhiScraper

__all__ = ["INDIA_SOURCE_SCRAPERS", "extract_causelist_pdf_records"]
