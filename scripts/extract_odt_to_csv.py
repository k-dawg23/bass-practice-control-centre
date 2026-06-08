#!/usr/bin/env python3

from __future__ import annotations

import csv
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from urllib.parse import urlparse


CSV_COLUMNS = [
    "type",
    "site",
    "course",
    "module",
    "lesson_title",
    "url",
    "skill_area",
    "difficulty",
    "estimated_minutes",
    "week",
    "day",
    "sort_order",
]

COURSE_ALIASES = {
    "technique-builders": "Technique Builders",
    "fretboard-mastery": "Fretboard Mastery",
    "htpb-8020dm-level-1": "80-20 Device Method - Level 1",
    "80-20-bass-2020": "80-20 Bass – 2025 Onwards",
    "80-20-bass-two-chord-matrixes": "80-20 Bass – Two Chord Matrixes",
    "origin-exercises-for-bass-players": "Origin Exercises For Bass Players",
    "real-world-sight-reading-1": "Real World Sight Reading 1",
    "million-dollar-basslines": "Million Dollar Basslines",
    "50-songs-level-1": "50 Songs Level 1",
}

MODULE_ALIASES = {
    ("million-dollar-basslines", "introduction"): "Introduction",
    ("million-dollar-basslines", "section-1-devices-part-1"): "Section 1 – Devices (Part 1)",
    ("million-dollar-basslines", "section-2-devices-part-2"): "Section 2 – Devices (Part 2)",
}


def slug_to_title(value: str) -> str:
    return re.sub(r"\s+", " ", value.replace("-", " ").replace("_", " ")).strip().title()


def normalize_site(hostname: str) -> str:
    site = hostname.replace("www.", "")
    if site == "8020bass.com":
        return "8020 Bass"
    return site


def infer_skill_area(course: str, module: str, lesson_title: str, content_type: str) -> str:
    text = f"{course} {module} {lesson_title}".lower()

    if content_type == "song":
        return "Songs"
    if "pluck" in text or "frett" in text or "technique" in text or "articulation" in text:
        return "Technique"
    if "notefinder" in text or "fretboard" in text or "root" in text or "triad" in text or "all keys" in text:
        return "Fretboard"
    if "rhythm" in text or "tempo" in text or "groove" in text:
        return "Rhythm"
    if "song" in text:
        return "Songs"
    if "composition" in text or "bass line" in text or "bassline" in text:
        return "Composition"
    if "device" in text or "80-20" in text or "chord progression" in text:
        return "Devices"
    return "General"


def classify_type(course: str, module: str, lesson_title: str) -> str:
    text = f"{course} {module} {lesson_title}".lower()
    if "song " in text or text.startswith("song"):
        return "song"
    return "lesson"


def get_path_parts(url: str) -> list[str]:
    path = urlparse(url).path.strip("/")
    return [part for part in path.split("/") if part]


def extract_entries(odt_path: Path) -> list[dict[str, str | None]]:
    with zipfile.ZipFile(odt_path) as archive:
        content_xml = archive.read("content.xml")

    root = ET.fromstring(content_xml)
    entries: list[dict[str, str | None]] = []

    for element in root.iter():
        if not (element.tag.endswith("}p") or element.tag.endswith("}h")):
            continue

        full_text = " ".join("".join(element.itertext()).split())
        if not full_text:
            continue

        href = None
        for child in element.iter():
            if child.tag.endswith("}a"):
                for key, value in child.attrib.items():
                    if key.endswith("}href"):
                        href = value
                        break
                if href:
                    break

        entries.append({"text": full_text, "url": href})

    return entries


def build_rows(entries: list[dict[str, str | None]]) -> list[dict[str, str]]:
    course_titles: dict[str, str] = {}
    module_titles: dict[tuple[str, str], str] = {}
    sort_order = 1
    rows: list[dict[str, str]] = []

    for entry in entries:
        text = entry["text"] or ""
        url = entry["url"]
        if not url:
            continue

        parts = get_path_parts(url)
        if not parts:
            continue

        hostname = urlparse(url).hostname or ""
        site = normalize_site(hostname)

        if len(parts) == 1:
            course_titles[parts[0]] = text
            continue

        if len(parts) == 2:
            course_titles.setdefault(parts[0], COURSE_ALIASES.get(parts[0], slug_to_title(parts[0])))
            module_titles[(parts[0], parts[1])] = text
            continue

        course_slug = parts[0]
        module_slug = parts[1]
        course = course_titles.get(course_slug, COURSE_ALIASES.get(course_slug, slug_to_title(course_slug)))
        module = module_titles.get(
            (course_slug, module_slug),
            MODULE_ALIASES.get((course_slug, module_slug), slug_to_title(module_slug)),
        )
        content_type = classify_type(course, module, text)

        rows.append(
            {
                "type": content_type,
                "site": site,
                "course": course,
                "module": module,
                "lesson_title": text,
                "url": url,
                "skill_area": infer_skill_area(course, module, text, content_type),
                "difficulty": "",
                "estimated_minutes": "",
                "week": "",
                "day": "",
                "sort_order": str(sort_order),
            }
        )
        sort_order += 1

    return rows


def lesson_number(title: str, prefix: str) -> int | None:
    match = re.match(rf"^{re.escape(prefix)}\s+(\d+)\b", title, flags=re.IGNORECASE)
    if match:
        return int(match.group(1))
    return None


def song_number(title: str) -> int | None:
    match = re.match(r"^Song\s+(\d+)\b", title, flags=re.IGNORECASE)
    if match:
        return int(match.group(1))
    return None


def device_method_week(title: str) -> int | None:
    match = re.match(r"^(?:L|Lesson\s+)?(\d+)\b", title, flags=re.IGNORECASE)
    if not match:
        return None
    lesson_id = int(match.group(1))
    if 1 <= lesson_id <= 5:
        return 1
    if 6 <= lesson_id <= 10:
        return 2
    if 11 <= lesson_id <= 15:
        return 3
    if 16 <= lesson_id <= 20:
        return 4
    if 21 <= lesson_id <= 25:
        return 5
    if 26 <= lesson_id <= 30:
        return 6
    if 31 <= lesson_id <= 35:
        return 7
    if 36 <= lesson_id <= 40:
        return 8
    return None


def assign_if_match(rows: list[dict[str, str]], week: int, predicate) -> None:
    for row in rows:
        if row["week"]:
            continue
        if predicate(row):
            row["week"] = str(week)


def assign_practice_plan(rows: list[dict[str, str]]) -> None:
    def title_equals(*titles: str):
        wanted = {title.lower() for title in titles}
        return lambda row: row["lesson_title"].lower() in wanted

    def title_startswith(prefix: str):
        return lambda row: row["lesson_title"].lower().startswith(prefix.lower())

    def number_in(prefix: str, numbers: set[int]):
        return lambda row: lesson_number(row["lesson_title"], prefix) in numbers

    def song_in(numbers: set[int]):
        return lambda row: song_number(row["lesson_title"]) in numbers

    def course_module(course: str, module: str, title_prefix: str | None = None):
        def predicate(row: dict[str, str]) -> bool:
            if row["course"] != course or row["module"] != module:
                return False
            return title_prefix is None or row["lesson_title"].lower().startswith(title_prefix.lower())

        return predicate

    def course_week(course: str, module: str):
        return lambda row: row["course"] == course and row["module"] == module

    def title_contains(*chunks: str):
        lowered = [chunk.lower() for chunk in chunks]

        def predicate(row: dict[str, str]) -> bool:
            text = row["lesson_title"].lower()
            return all(chunk in text for chunk in lowered)

        return predicate

    plan_rules = [
        (1, number_in("Plucking Hand", {1, 2, 3})),
        (1, number_in("Fretting Hand", {1, 2})),
        (1, number_in("Notefinder", {1, 2, 3})),
        (1, title_equals("Introduction To 8th Note Rhythmic Units", "8th Note Rhythmic Unit 1")),
        (1, title_equals("Day 1 – Getting Started – Root Notes", "Day 2 – Adding The 5th")),
        (1, song_in({1, 2})),
        (2, number_in("Plucking Hand", {4, 5, 6})),
        (2, number_in("Fretting Hand", {3, 4})),
        (2, number_in("Notefinder", {4, 5})),
        (2, title_equals("8th Note Rhythmic Unit 2")),
        (2, title_equals("Day 3 – The Major Triad", "Day 4 – The Minor Triad", "Day 5 – Connecting Devices")),
        (2, song_in({3})),
        (3, number_in("Plucking Hand", {7, 8, 9})),
        (3, number_in("Fretting Hand", {5, 6})),
        (3, number_in("Notefinder", {6, 7})),
        (3, title_equals("8th Note Rhythmic Unit 3")),
        (3, title_equals("Day 6 – Deliberate Composition 1", "Day 7 – Deliberate Composition 2", "Day 8 – Deliberate Composition 3")),
        (3, song_in({4, 5})),
        (4, number_in("Plucking Hand", {10, 11, 12})),
        (4, number_in("Fretting Hand", {7, 8})),
        (4, number_in("Notefinder", {8, 9, 10})),
        (4, title_equals("8th Note Rhythmic Unit 4", "8th Note Rhythmic Unit 5")),
        (4, title_equals("Day 9 – Deliberate Composition 4", "Day 10 – Deliberate Composition 5", "Day 11 Quarter Note To 8th Note", "Day 12 The R-5-8 Device And First Modifying Device")),
        (4, song_in({6, 7, 8})),
        (5, number_in("Plucking Hand", {13, 14, 15})),
        (5, number_in("Fretting Hand", {9, 10})),
        (5, lambda row: row["lesson_title"] in {"Level 2 Root Note And Cycle", "Level 3 Roots And Fifths"}),
        (5, course_week("80-20 Device Method - Level 1", "Week 1")),
        (5, song_in({9, 10, 11})),
        (6, number_in("Plucking Hand", {16, 17, 18})),
        (6, number_in("Fretting Hand", {11, 12})),
        (6, lambda row: row["lesson_title"] == "Level 2 Root Note And Cycle"),
        (6, course_week("80-20 Device Method - Level 1", "Week 2")),
        (6, song_in({12, 13, 14, 15})),
        (7, number_in("Plucking Hand", {19, 20, 21})),
        (7, lambda row: row["lesson_title"] in {"Level 4 Roots And Major Thirds", "Day 3 – The Major Triad", "Day 4 – The Minor Triad", "Unit 17 – Device 6 – The Minor Triad"}),
        (7, course_week("80-20 Device Method - Level 1", "Week 3")),
        (7, song_in({16, 17, 18})),
        (8, number_in("Plucking Hand", {22, 23, 24})),
        (8, lambda row: row["lesson_title"] == "Level 5 Roots, Fifths And Thirds"),
        (8, course_week("80-20 Device Method - Level 1", "Week 4")),
        (8, song_in({19, 20})),
        (9, course_week("80-20 Device Method - Level 1", "Week 5")),
        (
            9,
            lambda row: row["course"] == "Million Dollar Basslines"
            and (
                row["module"] == "Introduction"
                or row["lesson_title"] in {
                    "22 – Device 1 The Root Note",
                    "23 – Device 2 The Root And Fifth",
                    "24 – Device 3 The Root And Octave",
                }
            ),
        ),
        (9, song_in({21, 22, 23, 24, 25})),
        (10, course_week("80-20 Device Method - Level 1", "Week 6")),
        (
            10,
            lambda row: row["course"] == "Million Dollar Basslines"
            and row["lesson_title"]
            in {
                "25 – Device 4 The Root Fifth And Octave",
                "26 – Device 5 The Major Triad",
                "27 – Device 6 The Minor Triad",
                "28 – Device 7 The R-3-4-Ch/8-3-4-Ch",
            },
        ),
        (10, song_in({26, 27, 28, 29, 30})),
        (11, title_equals("Fretting Hand Articulations")),
        (11, course_week("80-20 Device Method - Level 1", "Week 7")),
        (11, lambda row: "deliberate composition" in row["lesson_title"].lower() or "what makes a good bass line" in row["lesson_title"].lower()),
        (11, song_in({31, 32, 33, 34, 35})),
        (12, course_week("80-20 Device Method - Level 1", "Week 8")),
        (12, lambda row: "composition" in row["skill_area"].lower() or "bass line" in row["lesson_title"].lower()),
        (12, song_in({36, 37, 38, 39, 40})),
    ]

    for week, predicate in plan_rules:
        assign_if_match(rows, week, predicate)

    # Fall back to the course-module week structure for device-method rows if needed.
    for row in rows:
        if row["week"] or row["course"] != "80-20 Device Method - Level 1":
            continue
        derived_week = device_method_week(row["lesson_title"])
        if derived_week is not None:
            row["week"] = str(derived_week + 4)


def write_csv(rows: list[dict[str, str]], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=CSV_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)


def main() -> int:
    if len(sys.argv) < 3:
        print("Usage: extract_odt_to_csv.py <input.odt> <output.csv>")
        return 1

    input_path = Path(sys.argv[1]).expanduser()
    output_path = Path(sys.argv[2]).expanduser()

    rows = build_rows(extract_entries(input_path))
    assign_practice_plan(rows)
    write_csv(rows, output_path)

    planned_rows = sum(1 for row in rows if row["week"])
    print(f"Wrote {len(rows)} rows to {output_path}")
    print(f"Assigned week to {planned_rows} rows")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
