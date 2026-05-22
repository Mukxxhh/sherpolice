"""PDF export stub — reportlab when available, else minimal PDF bytes."""

from __future__ import annotations

import base64
import io


def render_pdf_stub(title: str, body: str) -> str:
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.pdfgen import canvas

        buf = io.BytesIO()
        c = canvas.Canvas(buf, pagesize=A4)
        c.setFont("Helvetica-Bold", 14)
        c.drawString(50, 800, title[:80])
        c.setFont("Helvetica", 10)
        y = 770
        for line in (body or "").splitlines()[:40]:
            c.drawString(50, y, line[:100])
            y -= 14
            if y < 50:
                break
        c.showPage()
        c.save()
        return base64.b64encode(buf.getvalue()).decode("ascii")
    except ImportError:
        minimal = (
            b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
            b"2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n"
            b"3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R>>endobj\n"
            b"xref\n0 4\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n%%EOF"
        )
        return base64.b64encode(minimal).decode("ascii")
