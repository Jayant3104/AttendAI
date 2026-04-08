"""Script to generate the students import template Excel file."""
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter


def create_template():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Students Import Template"

    # Header styling
    header_fill = PatternFill(start_color="4F46E5", end_color="4F46E5", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF", size=11, name="DM Sans")
    border = Border(
        left=Side(style="thin", color="E0E7FF"),
        right=Side(style="thin", color="E0E7FF"),
        top=Side(style="thin", color="E0E7FF"),
        bottom=Side(style="thin", color="E0E7FF"),
    )

    headers = [
        "full_name",
        "university_number",
        "course",
        "year",
        "semester",
        "email",
        "phone_number",
    ]

    # Column widths
    widths = [25, 20, 30, 10, 12, 35, 18]

    for col, (header, width) in enumerate(zip(headers, widths), 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = border
        ws.column_dimensions[get_column_letter(col)].width = width
    ws.row_dimensions[1].height = 22

    # Sample data rows
    samples = [
        ["Alice Johnson", "CS-2021-001", "B.Sc Computer Science", "1st", "1st", "alice@university.edu", "+1234567890"],
        ["Bob Smith", "CS-2021-002", "B.Sc Computer Science", "1st", "1st", "bob@university.edu", "+0987654321"],
        ["Carol Williams", "EE-2020-015", "B.Eng Electrical Engineering", "2nd", "3rd", "carol@university.edu", ""],
        ["David Lee", "ME-2022-008", "B.Eng Mechanical Engineering", "1st", "2nd", "david@university.edu", "+1122334455"],
        ["Eva Martinez", "CS-2019-030", "B.Sc Computer Science", "3rd", "5th", "eva@university.edu", "+5544332211"],
    ]

    sample_fill = PatternFill(start_color="F5F3FF", end_color="F5F3FF", fill_type="solid")
    alt_fill = PatternFill(start_color="EEF2FF", end_color="EEF2FF", fill_type="solid")

    for row_idx, row_data in enumerate(samples, 2):
        fill = sample_fill if row_idx % 2 == 0 else alt_fill
        for col, value in enumerate(row_data, 1):
            cell = ws.cell(row=row_idx, column=col, value=value)
            cell.fill = fill
            cell.border = border
            cell.alignment = Alignment(horizontal="left", vertical="center")
        ws.row_dimensions[row_idx].height = 18

    # Notes sheet
    ws2 = wb.create_sheet("Instructions")
    ws2["A1"] = "Import Instructions"
    ws2["A1"].font = Font(bold=True, size=14, color="4F46E5")
    notes = [
        ("full_name", "Required. Full name of the student."),
        ("university_number", "Required. Unique ID, e.g. CS-2021-001."),
        ("course", "Required. E.g. 'B.Sc Computer Science'."),
        ("year", "Required. One of: 1st, 2nd, 3rd, 4th"),
        ("semester", "Required. One of: 1st, 2nd, 3rd, 4th, 5th, 6th, 7th, 8th"),
        ("email", "Required. Must be unique. Student will not receive verification email."),
        ("phone_number", "Optional. Include country code, e.g. +1234567890"),
    ]
    ws2["A3"] = "Column"
    ws2["B3"] = "Description"
    ws2["A3"].font = Font(bold=True)
    ws2["B3"].font = Font(bold=True)
    for i, (col, desc) in enumerate(notes, 4):
        ws2.cell(row=i, column=1, value=col).font = Font(bold=True, color="4F46E5")
        ws2.cell(row=i, column=2, value=desc)
    ws2.column_dimensions["A"].width = 22
    ws2.column_dimensions["B"].width = 55

    wb.save("students_import_template.xlsx")
    print("Template saved: students_import_template.xlsx")


if __name__ == "__main__":
    create_template()
