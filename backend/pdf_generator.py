# -*- coding: utf-8 -*-
"""Generates a clean, spacious PDF blade visual-inspection report.

Design
------
* The heading block only pre-fills the fields that are relevant for this part:
  Part Number, Part Name, Document No. (Rev), Drawing Reference,
  Specification No. and Inspection plan No. / Rev No.
* The "OK" column shows a real tick mark (U+2713). The tick is only written
  when the corresponding criterion is shown as qualified. When the AI model
  detected a matching defect, the affected rows are marked with a cross in
  the "NOT OK" column and the defect is echoed under "Remarks".
* Every criterion lists the basis of inspection:
    - Acceptance / requirement text
    - Inspection method (visual / tactile / gauge)
    - Reference drawing / balloon number
* The layout is deliberately spread out with generous spacing.
"""

import json
import os
from collections import Counter
from datetime import date

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Image,
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

# --------------------------------------------------------------------------- #
#  Unicode fonts - a TTF is required so that the tick (U+2713) renders        #
# --------------------------------------------------------------------------- #
_REGULAR_FONT = "Helvetica"
_BOLD_FONT = "Helvetica-Bold"
_HAS_UNICODE = False
_FONTS_LOADED = False


def _register_fonts():
    """Register a TTF font that contains the check/cross glyphs."""
    global _REGULAR_FONT, _BOLD_FONT, _HAS_UNICODE, _FONTS_LOADED
    if _FONTS_LOADED:
        return

    regular_candidates = []
    bold_candidates = []

    # matplotlib is a hard dependency of the backend and ships DejaVu.
    try:
        import matplotlib

        ttf_dir = os.path.join(matplotlib.get_data_path(), "fonts", "ttf")
        regular_candidates.append(os.path.join(ttf_dir, "DejaVuSans.ttf"))
        bold_candidates.append(os.path.join(ttf_dir, "DejaVuSans-Bold.ttf"))
    except Exception:
        pass

    # Fallback: well known window fonts.
    windir = os.environ.get("WINDIR") or r"C:\Windows"
    fonts_dir = os.path.join(windir, "Fonts")
    if os.path.isdir(fonts_dir):
        regular_candidates += [
            os.path.join(fonts_dir, "DejaVuSans.ttf"),
            os.path.join(fonts_dir, "seguisym.ttf"),
            os.path.join(fonts_dir, "arial.ttf"),
        ]
        bold_candidates += [
            os.path.join(fonts_dir, "DejaVuSans-Bold.ttf"),
            os.path.join(fonts_dir, "arialbd.ttf"),
        ]

    regular_path = next((p for p in regular_candidates if os.path.exists(p)), None)
    bold_path = next((p for p in bold_candidates if os.path.exists(p)), None)

    if regular_path is not None:
        pdfmetrics.registerFont(TTFont("DejaVu", regular_path))
        _REGULAR_FONT = "DejaVu"
        _HAS_UNICODE = True
    if bold_path is not None:
        pdfmetrics.registerFont(TTFont("DejaVu-Bold", bold_path))
        _BOLD_FONT = "DejaVu-Bold"

    _FONTS_LOADED = True


# --------------------------------------------------------------------------- #
#  Palette / static content                                                  #
# --------------------------------------------------------------------------- #
C_HEADER = colors.HexColor("#1F3864")        # brand navy
C_HEADER_LIGHT = colors.HexColor("#D9E2F3")
C_ALT = colors.HexColor("#F4F7FC")
C_BORDER = colors.HexColor("#93A9C8")
C_GREEN = colors.HexColor("#1E7A34")
C_RED = colors.HexColor("#B3261E")
C_GREY = colors.HexColor("#555555")

TICK = "\u2713"
CROSS = "\u2717"

# Only the fields the operator wants pre-filled are present here.
META_FIELDS = [
    ("Part Number", "NQF013151"),
    ("Part Name", "LFW BLADE"),
    ("Document No. (Rev)", "AS-FIR-10176C-215-00 (00)"),
    ("Drawing Reference", "NQF013151 - Balloon #18"),
    ("Specification No.", "RQSC12T-4003"),
    ("Inspection Plan No. / Rev No.", "10176C-INSP-M-00 / Rev 00"),
]
# (parameter question, acceptance basis / what to verify, inspection method)
PARAMETERS = [
    ("Is the blade free from Oil, Grease and Dirt?",
     "Aerofoil, root and dovetail shall be free from any oil, grease or dirt deposits.",
     "Visual check under proper lighting."),
    ("Is it free from Polishing Burns and damages?",
     "No rubbing / heat / polishing burns or polish damage on the surface.",
     "Visual check."),
    ("Is it free from Tactile cutter-path feed marks on the leading and trailing edges?",
     "The LE/TE surface shall show no cutter-feed / step / feed marks.",
     "Visual + tactile (finger drag) check."),
    ("Is it free from Nick marks?",
     "No nicks, dents or radial scratches anywhere on air foil or root.",
     "Visual check."),
    ("Is it free from Tactile pits / damages on the aerofoil surface?",
     "The airfoil surface shall be free from pits, dents and stars.",
     "Visual + tactile check."),
    ("Is it free from cutter-tool mismatch (undercuts) at the Eiffel-tower blend area?",
     "Blend at the Eiffel-tower area shall be smooth with no undercut.",
     "Visual + tactile check.  Ref: NQF013151 - Balloon #18"),
    ("Is it free from Rough Machining / Fish Scale marks?",
     "No rough machining zone or fish-scale pattern on the surface.",
     "Visual check under grazing lighting."),
    ("Is it free from embedded machining chips or Swarf?",
     "No chips or swarf embedded on any surface of the blade.",
     "Visual check."),
    ("Is it free from Cutter push-off marks at the tip extremities?",
     "Blade tips shall show no cutter push-off or torn material.",
     "Visual + tactile check."),
    ("Is the part free from Tactile burrs?",
     "No burr can be felt with the finger on any edge, root or airfoil.",
     "Tactile check (finger drag on all edges)."),
    ("Is it free from Tactile machining / chatter / mechanical dimpling?",
     "No chatter marks or mechanical dimpling on the surface.",
     "Visual + tactile check."),
    ("Is the grain structure normal?",
     "Etched grain flow shall be normal and continuous for this airfoil.",
     "Visual check (etch). Ref: BFL-VI-RRP-005"),
    ("Are all Weld-Stub edges sharp and free from burrs?",
     "Weld-stub edges shall be sharp and free from burrs / loose material.",
     "Visual + tactile check. Ref: Balloon #32, Sheet 1 (C15)"),
    ("Note down the Traceability Number of the blade",
     "Traceability number shall be legible and match the LOT / route card.",
     "Visual check. Ref: NQF013151 - Balloon #24"),
    ("Check Foot Profile all over the blade",
     "Aerofoil foot profile conforms to the drawing profile within limits.",
     "Visual + gauge check. Ref: NQF013151 - Balloon #15"),
]

# Maps the AI model defect class to the parameter rows (1-based) it violates.
# "pocket" alone is treated as an informational find by the classification rule.
DEFECT_TO_ROWS = {
    "Cutter marks and fish marks": {3, 7},
    "Fingerprints and stains": {1},
    "Ink marks": {5, 8, 14},
    "Jig Marks": {10, 15},
    "Machining Marks": {3, 8, 11},
    "Overcut": {6, 9},
    "Pocket": set(),
    "Scratches and Black spots": {4, 5},
}
def _load_predictions(session_dir):
    """Return ({defect_name: point_count}, {defect_name: [image names]})."""
    path = os.path.join(session_dir, "predictions.json")
    if not os.path.exists(path):
        return {}, {}

    try:
        with open(path, "r", encoding="utf-8-sig") as fh:
            data = json.load(fh)
    except Exception:
        return {}, {}

    counts = Counter()
    affecting = {}
    for item in data or []:
        filename = item.get("filename") or "[image]"
        for d in item.get("defects") or []:
            name = str(d.get("defect_name") or "").strip()
            if not name:
                continue
            counts[name] += 1
            affecting.setdefault(name, set()).add(filename)

    return dict(counts), {n: sorted(v) for n, v in affecting.items()}


def _evaluate(counts):
    """Return (failed_rows, per-row remark text) driven by the AI findings."""
    failed_rows = set()
    remarks = {}

    # The app treats a batch that only contains "pocket" as clear.
    serious = {n for n in counts if n.lower() != "pocket"}

    for name in serious:
        rows = DEFECT_TO_ROWS.get(name, {5})
        failed_rows.update(rows)

    for row in sorted(failed_rows):
        reasons = [
            n for n in serious if row in DEFECT_TO_ROWS.get(n, {})
        ]
        if reasons:
            remarks[row] = "AI: " + ", ".join(reasons)
    return failed_rows, remarks


def _pick_images(session_dir, limit=2):
    """Prefer the annotated (predicted_) images; take up to `limit` files."""
    if not os.path.isdir(session_dir):
        return []
    files = [
        f for f in os.listdir(session_dir)
        if f.lower().endswith((".jpg", ".jpeg", ".png")) and not f.startswith("mask_")
    ]
    predicted = sorted(f for f in files if f.startswith("predicted_"))
    others = sorted(f for f in files if not f.startswith("predicted_"))
    return (predicted + others)[:limit]


def _make_styles():
    """Paragraph styles shared by the whole report."""
    s = {}
    s["base"] = ParagraphStyle(
        "base", fontName=_REGULAR_FONT, fontSize=9, leading=12,
        textColor=colors.black, alignment=TA_LEFT,
    )
    s["cell"] = ParagraphStyle(
        "cell", parent=s["base"], spaceBefore=1, spaceAfter=1,
    )
    s["cell_bold"] = ParagraphStyle(
        "cell_bold", parent=s["cell"], fontName=_BOLD_FONT,
    )
    s["center"] = ParagraphStyle(
        "center", parent=s["cell"], alignment=TA_CENTER,
    )
    s["center_bold"] = ParagraphStyle(
        "center_bold", parent=s["cell_bold"], alignment=TA_CENTER,
    )
    s["meta_label"] = ParagraphStyle(
        "meta_label", parent=s["cell"], fontName=_BOLD_FONT,
        textColor=C_HEADER, alignment=TA_LEFT,
    )
    s["meta_value"] = ParagraphStyle(
        "meta_value", parent=s["cell"], fontName=_REGULAR_FONT,
        alignment=TA_LEFT,
    )
    s["title"] = ParagraphStyle(
        "title", fontName=_BOLD_FONT, fontSize=16, leading=19,
        textColor=C_HEADER, alignment=TA_LEFT,
    )
    s["subtitle"] = ParagraphStyle(
        "subtitle", fontName=_REGULAR_FONT, fontSize=8.5, leading=11,
        textColor=C_GREY, alignment=TA_LEFT,
    )
    s["doc_title"] = ParagraphStyle(
        "doc_title", fontName=_BOLD_FONT, fontSize=10, leading=13,
        textColor=colors.white, alignment=TA_CENTER,
    )
    s["sec"] = ParagraphStyle(
        "sec", fontName=_BOLD_FONT, fontSize=10, leading=13,
        textColor=colors.white, alignment=TA_LEFT,
    )
    s["note"] = ParagraphStyle(
        "note", fontName=_REGULAR_FONT, fontSize=8, leading=10.5,
        textColor=C_GREY, alignment=TA_LEFT,
    )
    return s


def _section_heading(text, width, styles=None):
    """A colour-filled section bar used to clearly separate report blocks."""
    style = styles["sec"] if styles else ParagraphStyle(
        "sec", fontName=_BOLD_FONT, fontSize=10, leading=13,
        textColor=colors.white, alignment=TA_LEFT)
    head = Table([[Paragraph(text, style)]], colWidths=[width])
    head.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), C_HEADER),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    return head


def _footer(canvas, doc, styles, report_title):
    """Simple footer with document name and page number."""
    canvas.saveState()
    canvas.setFont(_REGULAR_FONT, 7.5)
    canvas.setFillColor(C_GREY)
    canvas.drawString(0.5 * inch, 0.42 * inch,
                      "BHARAT FORGE AEROSPACE - MANUFACTURING ENGINEERING")
    canvas.drawCentredString(A4[0] / 2.0, 0.42 * inch, report_title)
    canvas.drawRightString(A4[0] - 0.5 * inch, 0.42 * inch,
                           "Page %d" % doc.page)
    canvas.restoreState()


def _build_title_block(styles, today_str, total_width):
    """Company banner + document identification box."""
    left = [
        Paragraph("BHARAT FORGE AEROSPACE", styles["title"]),
        Spacer(1, 2),
        Paragraph("MANUFACTURING ENGINEERING", styles["subtitle"]),
    ]
    right_cell = Table(
        [[Paragraph("BLADE VISUAL", styles["doc_title"])],
         [Paragraph("INSPECTION REPORT", styles["doc_title"])],
         [Paragraph(today_str, ParagraphStyle(
             "date", parent=styles["note"], textColor=colors.white,
             alignment=TA_CENTER, fontName=_REGULAR_FONT))]],
        colWidths=[2.4 * inch])
    right_cell.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), C_HEADER),
        ("BOX", (0, 0), (-1, -1), 1, colors.white),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))

    title_table = Table(
        [[left, right_cell]],
        colWidths=[total_width - 2.4 * inch, 2.4 * inch])
    title_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return title_table


def _build_meta_table(styles, total_width):
    """Heading block - pre-fills only the fields that matter for this part."""
    label_w = 2.1 * inch
    value_w = total_width - label_w
    rows = [[Paragraph(label, styles["meta_label"]),
             Paragraph(value, styles["meta_value"])]
            for label, value in META_FIELDS]
    meta = Table(rows, colWidths=[label_w, value_w])
    meta.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.75, C_BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("BACKGROUND", (0, 0), (0, -1), C_HEADER_LIGHT),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, C_ALT]),
    ]))
    return meta


def _build_inspection_block(styles, session_dir, total_width):
    cell_w = total_width / 2.0
    img_width = 1.9 * inch
    images = _pick_images(session_dir)

    def make_cell(title, image_path=None):
        inner = [Paragraph(title, styles["cell_bold"])]
        if image_path:
            inner.append(Spacer(1, 8))
            inner.append(Image(image_path, width=img_width, height=img_width))
        return inner

    imgs = images or [None, None]
    c1 = make_cell(
        "INSPECTION SEQUENCE (I)<br/>Bottom to top - Suction side (convex)",
        imgs[0] and os.path.join(session_dir, imgs[0]))
    c2 = make_cell(
        "INSPECTION SEQUENCE (II)<br/>Flip - top to bottom - Pressure side (concave)",
        imgs[1] and os.path.join(session_dir, imgs[1]))

    block = Table([[c1, c2]], colWidths=[cell_w, cell_w])
    block.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.75, C_BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    return block
def _build_params_table(styles, failed_rows, remarks, total_width):
    """Inspection criteria grid with tick/cross driven by the AI findings."""
    col_widths = [0.5 * inch, 2.55 * inch, 2.55 * inch,
                  0.55 * inch, 0.55 * inch, 1.0 * inch]
    scale = total_width / sum(col_widths)          # keep the total compact
    col_widths = [w * scale for w in col_widths]

    header = [
        Paragraph("Sl No.", styles["center_bold"]),
        Paragraph("Inspection Parameters", styles["center_bold"]),
        Paragraph("Requirements / Basis of Inspection", styles["center_bold"]),
        Paragraph("OK", styles["center_bold"]),
        Paragraph("NOT OK", styles["center_bold"]),
        Paragraph("Remarks / Comments", styles["center_bold"]),
    ]
    data = [header]

    for idx, (param, criterion, method) in enumerate(PARAMETERS, start=1):
        crossed = idx in failed_rows
        ok_cell = ""
        cross_cell = ""
        if not crossed:
            if _HAS_UNICODE:
                ok_cell = Paragraph(
                    '<font color="#1E7A34"><b>%s</b></font>' % TICK,
                    styles["center_bold"])
            else:
                ok_cell = Paragraph("OK", styles["center_bold"])
        else:
            if _HAS_UNICODE:
                cross_cell = Paragraph(
                    '<font color="#B3261E"><b>%s</b></font>' % CROSS,
                    styles["center_bold"])
            else:
                cross_cell = Paragraph("X", styles["center_bold"])

        basis = "%s<br/><font color='#1F3864'><b>How to inspect :</b></font> %s" % (
            criterion, method)
        data.append([
            Paragraph(str(idx), styles["center"]),
            Paragraph(param, styles["cell"]),
            Paragraph(basis, styles["cell"]),
            ok_cell,
            cross_cell,
            Paragraph(remarks.get(idx, ""), styles["cell"]),
        ])

    table = Table(data, colWidths=col_widths, repeatRows=1)
    style = [
        ("GRID", (0, 0), (-1, -1), 0.5, C_BORDER),
        ("BACKGROUND", (0, 0), (-1, 0), C_HEADER),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, C_ALT]),
    ]
    for row in range(1, len(data)):
        if row - 1 in failed_rows:
            style.append(
                ("BACKGROUND", (0, row), (-1, row), colors.HexColor("#FDECEA")))
    table.setStyle(TableStyle(style))
    return table


def _build_ai_summary(styles, counts, affecting, failed_rows, total_width):
    """Small table that explains why rows were ticked or crossed."""
    col_widths = [3.3 * inch, 0.8 * inch, 1.1 * inch, 2.5 * inch]
    col_widths = [c * total_width / sum(col_widths) for c in col_widths]

    header = [
        Paragraph("AI Detected Defect", styles["center_bold"]),
        Paragraph("Points", styles["center_bold"]),
        Paragraph("Images", styles["center_bold"]),
        Paragraph("Result", styles["center_bold"]),
    ]
    data = [header]

    pass_label = ("%s Qualified" % TICK) if _HAS_UNICODE else "Qualified"
    fail_label = ("%s NOT OK" % CROSS) if _HAS_UNICODE else "NOT OK"

    if not counts:
        data.append([
            Paragraph("No defects detected on the blade", styles["cell"]),
            Paragraph("0", styles["center"]),
            Paragraph("-", styles["center"]),
            Paragraph('<font color="#1E7A34"><b>%s</b></font>' % pass_label,
                      styles["center_bold"]),
        ])
    else:
        for name, cnt in sorted(counts.items()):
            imgs = len(affecting.get(name, []))
            is_pocket = name.lower() == "pocket"
            if is_pocket:
                res = Paragraph(
                    '<font color="#1E7A34"><b>Informational</b></font>',
                    styles["center_bold"])
            else:
                res = Paragraph(
                    '<font color="#B3261E"><b>%s</b></font>' % fail_label,
                    styles["center_bold"])
            data.append([
                Paragraph(name, styles["cell"]),
                Paragraph(str(cnt), styles["center"]),
                Paragraph(str(imgs), styles["center"]),
                res,
            ])

        rule = Paragraph(
            "Overall: %s" % (
                "PART ACCEPTABLE - FIT" if not failed_rows
                else "PART NOT ACCEPTABLE - DEFECTIVE"),
            ParagraphStyle(
                "rule", parent=styles["center_bold"],
                textColor=(C_GREEN if not failed_rows else C_RED)))
        data.append([rule, "", "", ""])

    table = Table(data, colWidths=col_widths)
    table.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.5, C_BORDER),
        ("BACKGROUND", (0, 0), (-1, 0), C_HEADER),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, C_ALT]),
    ]))
    return table
def _build_remarks_and_sigs(styles, total_width):
    """Remarks block plus the Inspected / Reviewed signature rows."""
    if _HAS_UNICODE:
        legend = ("<b>Tick (%s)</b> = criterion qualified.  "
                  "<b>Cross (%s)</b> = criterion NOT qualified.  " % (TICK, CROSS))
    else:
        legend = ("<b>OK</b> = criterion satisfied.  "
                  "<b>X</b> = criterion NOT qualified.  ")
    notes = Paragraph(
        legend +
        "Automatic defect detection by the AI model is a decision-support "
        "input; the final accept / reject decision is taken by the "
        "authorised inspector after confirming the part.", styles["note"])

    remarks_head = Table(
        [[Paragraph("REMARKS / COMMENTS", styles["cell_bold"])]],
        colWidths=[total_width])
    remarks_head.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.75, C_BORDER),
        ("BACKGROUND", (0, 0), (-1, -1), C_HEADER_LIGHT),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    remarks_body = Table([[""]], colWidths=[total_width])
    remarks_body.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.75, C_BORDER),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 26),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 26),
    ]))

    sig_rows = [
        [Paragraph("<b>Inspected by</b>", styles["cell_bold"]),
         "Name :", "Designation :", "Date :", "Signature :"],
        ["", "", "", "", ""],
        [Paragraph("<b>Reviewed / Approved by</b>", styles["cell_bold"]),
         "Name :", "Designation :", "Date :", "Signature :"],
        ["", "", "", "", ""],
    ]
    sig = Table(sig_rows,
                colWidths=[1.35 * inch, 1.6 * inch, 1.6 * inch,
                           1.15 * inch, 2.0 * inch])
    sig.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.75, C_BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 20),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 20),
        ("BACKGROUND", (0, 0), (0, 0), C_HEADER_LIGHT),
        ("BACKGROUND", (0, 2), (0, 2), C_HEADER_LIGHT),
    ]))

    return notes, remarks_head, remarks_body, sig
def create_pdf_report(session_dir, output_path, report_title="Blade Visual Inspection Report"):
    """Build a clean, spacious inspection report PDF.

    Parameters
    ----------
    session_dir : str
        Folder containing the predicted images and ``predictions.json``
        (written by the ``/predict`` endpoint).
    output_path : str
        Destination PDF file name.
    report_title : str
        Short title shown in the page footer.
    """
    _register_fonts()
    styles = _make_styles()

    total_width = A4[0] - 0.75 * inch   # 0.75in = ~27pt left + right margins
    margins = 0.375 * inch

    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=margins,
        rightMargin=margins,
        topMargin=0.5 * inch,
        bottomMargin=0.65 * inch,
        title="Blade Visual Inspection Report",
        author="Bharat Forge Aerospace",
    )

    counts, affecting = _load_predictions(session_dir)
    failed_rows, remarks = _evaluate(counts)

    today_str = date.today().strftime("%d %b %Y")
    elements = []

    # 1. Title banner
    elements.append(_build_title_block(styles, today_str, total_width))
    elements.append(Spacer(1, 14))

    # 2. Part identification (pre-filled fields only)
    elements.append(_section_heading(
        "PART IDENTIFICATION", total_width, styles))
    elements.append(Spacer(1, 4))
    elements.append(_build_meta_table(styles, total_width))
    elements.append(Spacer(1, 14))

    # 3. Inspection sequence + captured images
    elements.append(_section_heading(
        "METHOD OF INSPECTION", total_width, styles))
    elements.append(Spacer(1, 4))
    elements.append(_build_inspection_block(styles, session_dir, total_width))
    elements.append(Spacer(1, 14))

    # 4. AI defect summary
    elements.append(_section_heading(
        "AI VISION SUMMARY", total_width, styles))
    elements.append(Spacer(1, 4))
    elements.append(_build_ai_summary(
        styles, counts, affecting, failed_rows, total_width))
    elements.append(Spacer(1, 14))

    # 5. Inspection criteria
    elements.append(_section_heading(
        "INSPECTION PARAMETERS", total_width, styles))
    elements.append(Spacer(1, 4))
    elements.append(_build_params_table(
        styles, failed_rows, remarks, total_width))
    elements.append(Spacer(1, 14))

    # 6. Remarks
    elements.append(_section_heading(
        "REMARKS & NOTES", total_width, styles))
    elements.append(Spacer(1, 4))
    notes, remarks_head, remarks_body, sig = _build_remarks_and_sigs(
        styles, total_width)
    elements.append(notes)
    elements.append(Spacer(1, 6))
    elements.append(remarks_head)
    elements.append(remarks_body)
    elements.append(Spacer(1, 14))

    # 7. Signatures
    elements.append(_section_heading(
        "AUTHORISATION", total_width, styles))
    elements.append(Spacer(1, 4))
    elements.append(KeepTogether([sig]))
    elements.append(Spacer(1, 4))

    doc.build(elements, onFirstPage=lambda c, d: _footer(
        c, d, styles, report_title),
        onLaterPages=lambda c, d: _footer(c, d, styles, report_title))
    return output_path


if __name__ == "__main__":
    import sys

    out = sys.argv[2] if len(sys.argv) > 2 else "_sample_report.pdf"
    _dir = sys.argv[1] if len(sys.argv) > 1 else "."
    create_pdf_report(_dir, out)
    print("Wrote", out)