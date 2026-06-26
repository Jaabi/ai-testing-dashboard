import json
import xml.etree.ElementTree as ET
from dataclasses import dataclass


@dataclass
class ParsedTestCase:
    name: str
    status: str
    duration_ms: float | None = None
    message: str | None = None
    stack_trace: str | None = None


@dataclass
class ParsedTestRun:
    framework: str
    total: int
    passed: int
    failed: int
    skipped: int
    test_cases: list[ParsedTestCase]


def _normalize_status(raw: str) -> str:
    value = raw.strip().lower()
    if value in {"pass", "passed", "success", "ok"}:
        return "passed"
    if value in {"fail", "failed", "error"}:
        return "failed"
    if value in {"skip", "skipped", "ignored"}:
        return "skipped"
    return value


def parse_junit_xml(content: str) -> ParsedTestRun:
    root = ET.fromstring(content)
    test_cases: list[ParsedTestCase] = []

    for testcase in root.iter("testcase"):
        name = testcase.attrib.get("name", "unknown")
        classname = testcase.attrib.get("classname")
        full_name = f"{classname}.{name}" if classname else name
        duration_ms = None
        if "time" in testcase.attrib:
            try:
                duration_ms = float(testcase.attrib["time"]) * 1000
            except ValueError:
                duration_ms = None

        failure = testcase.find("failure")
        error = testcase.find("error")
        skipped = testcase.find("skipped")

        if failure is not None:
            message = failure.attrib.get("message") or (failure.text or "").strip()
            stack_trace = (failure.text or "").strip()
            status = "failed"
        elif error is not None:
            message = error.attrib.get("message") or (error.text or "").strip()
            stack_trace = (error.text or "").strip()
            status = "failed"
        elif skipped is not None:
            message = skipped.attrib.get("message") or (skipped.text or "").strip() or "skipped"
            stack_trace = None
            status = "skipped"
        else:
            message = None
            stack_trace = None
            status = "passed"

        test_cases.append(
            ParsedTestCase(
                name=full_name,
                status=status,
                duration_ms=duration_ms,
                message=message,
                stack_trace=stack_trace,
            )
        )

    passed = sum(1 for tc in test_cases if tc.status == "passed")
    failed = sum(1 for tc in test_cases if tc.status == "failed")
    skipped = sum(1 for tc in test_cases if tc.status == "skipped")
    total = len(test_cases)

    return ParsedTestRun(
        framework="junit",
        total=total,
        passed=passed,
        failed=failed,
        skipped=skipped,
        test_cases=test_cases,
    )


def parse_json_results(content: str) -> ParsedTestRun:
    payload = json.loads(content)
    raw_tests = payload.get("tests", payload if isinstance(payload, list) else [])
    test_cases: list[ParsedTestCase] = []

    for item in raw_tests:
        status = _normalize_status(str(item.get("status", "unknown")))
        duration = item.get("duration") or item.get("duration_ms")
        duration_ms = float(duration) if duration is not None else None
        if duration_ms is not None and duration_ms < 1000 and "duration_ms" not in item:
            duration_ms *= 1000

        test_cases.append(
            ParsedTestCase(
                name=str(item.get("name", "unknown")),
                status=status,
                duration_ms=duration_ms,
                message=item.get("message"),
                stack_trace=item.get("stack_trace") or item.get("stackTrace"),
            )
        )

    passed = sum(1 for tc in test_cases if tc.status == "passed")
    failed = sum(1 for tc in test_cases if tc.status == "failed")
    skipped = sum(1 for tc in test_cases if tc.status == "skipped")
    total = len(test_cases)

    return ParsedTestRun(
        framework=str(payload.get("framework", "json")),
        total=total,
        passed=passed,
        failed=failed,
        skipped=skipped,
        test_cases=test_cases,
    )


def parse_upload(filename: str, content: str) -> ParsedTestRun:
    lower = filename.lower()
    if lower.endswith(".xml"):
        return parse_junit_xml(content)
    if lower.endswith(".json"):
        return parse_json_results(content)
    raise ValueError("Unsupported file type. Upload .xml or .json test results.")
