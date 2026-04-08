from io import BytesIO
from typing import List, Optional
from datetime import datetime
import openpyxl
from openpyxl.styles import (
    Font, Fill, PatternFill, Alignment, Border, Side, GradientFill
)
from openpyxl.utils import get_column_letter
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, HRFlowable
)


def generate_attendance_excel(sessions_data: List[dict]) -> bytes:
    """Generate Excel attendance report."""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Attendance Report"

    # Styles
    header_fill = PatternFill(start_color="4F46E5", end_color="4F46E5", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF", size=11)
    present_fill = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
    absent_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
    title_font = Font(bold=True, size=14, color="4F46E5")
    border = Border(
        left=Side(style="thin", color="E0E7FF"),
        right=Side(style="thin", color="E0E7FF"),
        top=Side(style="thin", color="E0E7FF"),
        bottom=Side(style="thin", color="E0E7FF"),
    )

    # Title
    ws.merge_cells("A1:J1")
    ws["A1"] = "AI Attendance System - Attendance Report"
    ws["A1"].font = title_font
    ws["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 30

    ws["A2"] = f"Generated: {datetime.now().strftime('%B %d, %Y %H:%M')}"
    ws["A2"].font = Font(italic=True, color="6B7280", size=10)
    ws.row_dimensions[2].height = 20

    row = 4

    for session in sessions_data:
        # Session header
        ws.merge_cells(f"A{row}:J{row}")
        ws[f"A{row}"] = f"Session: {session['subject']} | {session['course']} | {session['date']}"
        ws[f"A{row}"].font = Font(bold=True, size=11, color="4F46E5")
        ws[f"A{row}"].fill = PatternFill(start_color="EEF2FF", end_color="EEF2FF", fill_type="solid")
        ws.row_dimensions[row].height = 22
        row += 1

        # Summary row
        ws[f"A{row}"] = f"Present: {session.get('present_count', 0)} | Absent: {session.get('absent_count', 0)} | Total: {session.get('total_students', 0)}"
        ws[f"A{row}"].font = Font(size=10, color="374151")
        ws.merge_cells(f"A{row}:J{row}")
        row += 1

        # Column headers
        headers = ["#", "Student Name", "University No.", "Course", "Year", "Semester", "Email", "Status", "Confidence", "Marked At"]
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=row, column=col, value=header)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = Alignment(horizontal="center", vertical="center")
            cell.border = border
        ws.row_dimensions[row].height = 20
        row += 1

        # Data rows
        for idx, record in enumerate(session.get("records", []), 1):
            status = record.get("status", "absent")
            fill = present_fill if status == "present" else absent_fill

            data = [
                idx,
                record.get("student_name", ""),
                record.get("university_number", ""),
                record.get("course", ""),
                record.get("year", ""),
                record.get("semester", ""),
                record.get("email", ""),
                status.upper(),
                f"{record.get('confidence_score', 0):.1f}%" if record.get("confidence_score") else "N/A",
                record.get("marked_at", ""),
            ]

            for col, value in enumerate(data, 1):
                cell = ws.cell(row=row, column=col, value=value)
                cell.fill = fill
                cell.border = border
                cell.alignment = Alignment(horizontal="center", vertical="center")

            row += 1

        row += 2  # Spacing between sessions

    # Column widths
    widths = [5, 25, 18, 20, 8, 10, 30, 10, 12, 20]
    for col, width in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(col)].width = width

    output = BytesIO()
    wb.save(output)
    output.seek(0)
    return output.getvalue()


def generate_attendance_pdf(sessions_data: List[dict], title: str = "Attendance Report") -> bytes:
    """Generate PDF attendance report."""
    output = BytesIO()
    doc = SimpleDocTemplate(
        output,
        pagesize=landscape(A4),
        rightMargin=0.5 * inch,
        leftMargin=0.5 * inch,
        topMargin=0.5 * inch,
        bottomMargin=0.5 * inch,
    )

    styles = getSampleStyleSheet()
    elements = []

    # Title
    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Title"],
        fontSize=18,
        textColor=colors.HexColor("#4f46e5"),
        spaceAfter=6,
        fontName="Helvetica-Bold",
    )
    subtitle_style = ParagraphStyle(
        "Subtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#6b7280"),
        spaceAfter=12,
    )
    section_style = ParagraphStyle(
        "Section",
        parent=styles["Normal"],
        fontSize=12,
        textColor=colors.HexColor("#4f46e5"),
        fontName="Helvetica-Bold",
        spaceAfter=4,
        spaceBefore=12,
    )

    elements.append(Paragraph("AI Attendance System", title_style))
    elements.append(Paragraph(f"{title} | Generated: {datetime.now().strftime('%B %d, %Y %H:%M')}", subtitle_style))
    elements.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#4f46e5")))
    elements.append(Spacer(1, 12))

    for session in sessions_data:
        elements.append(Paragraph(
            f"Subject: {session['subject']} | Course: {session['course']} | "
            f"Year: {session.get('year', '')} | Semester: {session.get('semester', '')} | Date: {session['date']}",
            section_style
        ))
        elements.append(Paragraph(
            f"Present: {session.get('present_count', 0)} | Absent: {session.get('absent_count', 0)} | "
            f"Total: {session.get('total_students', 0)} | "
            f"Rate: {(session['present_count']/session['total_students']*100):.1f}%" if session.get('total_students') else "Rate: N/A",
            subtitle_style
        ))

        # Table
        table_data = [["#", "Student Name", "University No.", "Course", "Year", "Sem", "Status", "Confidence"]]

        for idx, record in enumerate(session.get("records", []), 1):
            status = record.get("status", "absent")
            table_data.append([
                str(idx),
                record.get("student_name", "")[:30],
                record.get("university_number", ""),
                record.get("course", "")[:20],
                record.get("year", ""),
                record.get("semester", ""),
                status.upper(),
                f"{record.get('confidence_score', 0):.1f}%" if record.get("confidence_score") else "N/A",
            ])

        col_widths = [0.4 * inch, 2 * inch, 1.5 * inch, 1.8 * inch, 0.6 * inch, 0.6 * inch, 0.9 * inch, 1 * inch]

        table = Table(table_data, colWidths=col_widths, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 9),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f5f3ff")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e0e7ff")),
            ("FONTSIZE", (0, 1), (-1, -1), 8),
            ("ROWHEIGHT", (0, 0), (-1, -1), 18),
        ]))

        # Color code status column
        for row_idx, record in enumerate(session.get("records", []), 1):
            status = record.get("status", "absent")
            bg = colors.HexColor("#dcfce7") if status == "present" else colors.HexColor("#fee2e2")
            txt = colors.HexColor("#166534") if status == "present" else colors.HexColor("#991b1b")
            table.setStyle(TableStyle([
                ("BACKGROUND", (6, row_idx), (6, row_idx), bg),
                ("TEXTCOLOR", (6, row_idx), (6, row_idx), txt),
                ("FONTNAME", (6, row_idx), (6, row_idx), "Helvetica-Bold"),
            ]))

        elements.append(table)
        elements.append(Spacer(1, 16))

    def add_page_number(canvas, doc):
        canvas.saveState()
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#6b7280"))
        canvas.drawRightString(
            landscape(A4)[0] - 0.5 * inch,
            0.3 * inch,
            f"Page {doc.page}",
        )
        canvas.restoreState()

    doc.build(elements, onFirstPage=add_page_number, onLaterPages=add_page_number)
    output.seek(0)
    return output.getvalue()
