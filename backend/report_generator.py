import os
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, Border, Side, PatternFill
from openpyxl.drawing.image import Image as ExcelImage
import datetime

def create_excel_report(session_dir, output_path):
    wb = Workbook()
    ws = wb.active
    ws.title = "Inspection Report"

    # Define styles
    bold_font = Font(bold=True)
    center_aligned = Alignment(horizontal="center", vertical="center", wrap_text=True)
    left_aligned = Alignment(horizontal="left", vertical="center", wrap_text=True)
    
    thin_border = Border(left=Side(style='thin'), right=Side(style='thin'),
                         top=Side(style='thin'), bottom=Side(style='thin'))

    # Set column widths
    ws.column_dimensions['A'].width = 8
    ws.column_dimensions['B'].width = 40
    ws.column_dimensions['C'].width = 40
    ws.column_dimensions['D'].width = 10
    ws.column_dimensions['E'].width = 10
    ws.column_dimensions['F'].width = 25

    # Header section
    ws.merge_cells('A1:F1')
    ws['A1'] = "BHARAT FORGE AEROSPACE - Manufacturing Engineering"
    ws['A1'].font = Font(bold=True, size=14)
    ws['A1'].alignment = center_aligned

    headers = [
        ("Customer Name", "Rolls-Royce", "BFL Die #", "10176C", "Serial #", ""),
        ("Customer Part/Drw #", "Part No: NQF013151", "Part Name", "LFW BLADE", "Document No. (Rev)", "AS-FIR-10176C-215-00 (00)"),
        ("Work Order #", "NA", "Drawing Reference", "NQF013151-Balloon #18", "Inspection plan No / Rev No.", "10176C-INSP-M-00 / Rev 00")
    ]

    for row_idx, row_data in enumerate(headers, start=3):
        for col_idx, value in enumerate(row_data, start=1):
            cell = ws.cell(row=row_idx, column=col_idx, value=value)
            cell.border = thin_border
            if col_idx in [1, 3, 5]:
                cell.font = bold_font
            cell.alignment = left_aligned

    # Images section
    ws.merge_cells('A6:B6')
    ws['A6'] = "Method of Inspection:\n(I) Bottom to top from Suction side(convex)"
    ws['A6'].border = thin_border
    ws['A6'].font = bold_font
    ws['A6'].alignment = Alignment(wrap_text=True, vertical="top")

    ws.merge_cells('C6:F6')
    ws['C6'] = "(II) Flip ,Top to bottom from pressure side (Concave)"
    ws['C6'].border = thin_border
    ws['C6'].font = bold_font
    ws['C6'].alignment = Alignment(wrap_text=True, vertical="top")

    ws.row_dimensions[6].height = 120

    # Insert images if available in session_dir
    if os.path.exists(session_dir):
        images = [f for f in os.listdir(session_dir) if f.endswith(('.jpg', '.png')) and not f.startswith('mask_')]
        if len(images) > 0:
            img_path = os.path.join(session_dir, images[0])
            img = ExcelImage(img_path)
            img.width = 150
            img.height = 150
            ws.add_image(img, 'A6')
        if len(images) > 1:
            img_path2 = os.path.join(session_dir, images[1])
            img2 = ExcelImage(img_path2)
            img2.width = 150
            img2.height = 150
            ws.add_image(img2, 'C6')

    # Parameters Table
    ws.append(["Sl No.", "Inspection Parameters", "Requirements/Reference", "OK", "NOT OK", "Remarks / comments"])
    for col in range(1, 7):
        cell = ws.cell(row=7, column=col)
        cell.font = bold_font
        cell.alignment = center_aligned
        cell.border = thin_border
        cell.fill = PatternFill(start_color="DDDDDD", end_color="DDDDDD", fill_type="solid")

    parameters = [
        "Is it free from Oil, Grease and Dirt?",
        "Is it free from Polishing Burns and damages?",
        "Is it free from Tactile cutter path feed marks on the Leading and Trailing edges?",
        "Is it free from Nicks marks?",
        "Is it free from Tactile Pits/damages on the aerofoil surface?",
        "Is it free from cutter tool mismatch(Undercuts) at the Eiffel tower blend area?",
        "Is it free from Rough Machining/Fish Scale marks?",
        "Is it free from embedded machining chips or Swarf?",
        "Is it free from Cutter push off marks at tip Extremities?",
        "Is the part free from Tactile burrs?",
        "Is it free from Tactile Machining/ chatter Marks / mechanical Dimpling",
        "Is the grain structure normal?",
        "Are all Weld Stub edges remains sharp and free from burrs?",
        "Note Down Traceability Number of Blade",
        "Check Foot Profile allover the Blade"
    ]

    references = [
        "Should be free from Oil, Grease and Dirt",
        "should be free from Polishing Burns and damages",
        "Should be free from Tactile cutter path feed marks on the Leading and Trailing Edge.",
        "Should be free from Nick Marks.",
        "Should be free from Tactile Pits/damages on the aerofoil surface.",
        "Should be free from cutter tool mismatch (Undercuts) at the Eiffel tower blend area.",
        "Should be free from Rough machining, Fish scale marks.",
        "Should be free from embedded machining chips and swarf.",
        "Should be free from cutter push off marks at tip extremities.",
        "Should be free from tactile burrs.",
        "Should be free from Tactile Machining, Chatter marks, mechanical dimpling.",
        "Grain structure should be normal. ( Refer BFL-VI-RRP-005 )",
        "Weld Stub edges to be remains sharp and free from burrs. ( Refer NQF013151, Balloon#32 (Sheet 1, C15))",
        "Check whether the traceability number has been marked properly ( Refer NQF013151, Balloon # 24)",
        "( Refer NQF013151, Balloon#15)"
    ]

    # Assume all OK for this template, can be adjusted based on AI results
    for i, (param, ref) in enumerate(zip(parameters, references), 1):
        row = [i, param, ref, "✓", "", ""]
        ws.append(row)
        for col in range(1, 7):
            cell = ws.cell(row=7+i, column=col)
            cell.border = thin_border
            cell.alignment = left_aligned if col in [2, 3] else center_aligned

    # Remarks and Signatures
    r_idx = 7 + len(parameters) + 1
    ws.merge_cells(start_row=r_idx, start_column=1, end_row=r_idx+2, end_column=6)
    ws.cell(row=r_idx, column=1, value="Remarks / Comment:").alignment = Alignment(vertical="top")
    for r in range(r_idx, r_idx+3):
        for c in range(1, 7):
            ws.cell(row=r, column=c).border = thin_border

    r_idx += 3
    # Inspected by
    ws.cell(row=r_idx, column=1, value="Inspected by").border = thin_border
    ws.merge_cells(start_row=r_idx, start_column=2, end_row=r_idx, end_column=3)
    ws.cell(row=r_idx, column=2, value="Name:").border = thin_border
    ws.cell(row=r_idx, column=4, value="Designation:").border = thin_border
    ws.cell(row=r_idx, column=5, value="Date:").border = thin_border
    ws.cell(row=r_idx, column=6, value="Signature:").border = thin_border

    r_idx += 1
    # Reviewed by
    ws.cell(row=r_idx, column=1, value="Reviewed by").border = thin_border
    ws.merge_cells(start_row=r_idx, start_column=2, end_row=r_idx, end_column=3)
    ws.cell(row=r_idx, column=2, value="Name:").border = thin_border
    ws.cell(row=r_idx, column=4, value="Designation:").border = thin_border
    ws.cell(row=r_idx, column=5, value="Date:").border = thin_border
    ws.cell(row=r_idx, column=6, value="Signature:").border = thin_border

    wb.save(output_path)
    return output_path
