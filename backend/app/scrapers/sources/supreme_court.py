from __future__ import annotations

import logging
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from app.scrapers.base import BaseScraper
from app.scrapers.sources.india_sources import extract_causelist_pdf_records

logger = logging.getLogger(__name__)


class SupremeCourtCauseListScraper(BaseScraper):
    """Dedicated cause-list PDF scraper for Supreme Court of India."""

    source_name = "supreme_court"
    _cause_list_url = "https://www.sci.gov.in/cause-list/"
    _court_name = "Supreme Court of India"
    _court_level = "supreme"
    _state = "National"

    def run(self) -> list[tuple]:
        output = []
        for raw in self.fetch_urls([self._cause_list_url]):
            for record in self.parse(raw):
                output.append((raw, record))
        return output

    def parse(self, raw) -> list[dict]:
        """Parse Supreme Court cause-list page and its latest cause-list PDFs."""
        records: list[dict] = []
        seen: set[str] = set()

        cause_list_raw = raw
        if "cause-list" not in (raw.url or ""):
            try:
                cause_list_raw = self.fetch_url(self._cause_list_url)
            except Exception as exc:
                logger.warning("[supreme_court] failed to fetch %s: %s", self._cause_list_url, exc)

        soup = BeautifulSoup(cause_list_raw.content, "lxml")
        pdf_urls: list[str] = []
        for a in soup.find_all("a", href=True):
            href = a["href"].strip()
            lowered = href.lower()
            if ".pdf" in lowered and "jonew/cl/" in lowered:
                full_url = urljoin("https://www.sci.gov.in/", href)
                if full_url not in pdf_urls:
                    pdf_urls.append(full_url)

        for pdf_url in pdf_urls[:2]:
            try:
                pdf_raw = self.fetch_url(pdf_url)
            except Exception as exc:
                logger.warning("[supreme_court] failed PDF %s: %s", pdf_url, exc)
                continue

            records.extend(
                extract_causelist_pdf_records(
                    pdf_raw.content,
                    source_url=pdf_url,
                    court_name=self._court_name,
                    court_level=self._court_level,
                    state=self._state,
                    default_bench="Supreme Court Bench",
                    max_records=40 - len(records),
                    seen=seen,
                )
            )
            if len(records) >= 40:
                break

        return records
