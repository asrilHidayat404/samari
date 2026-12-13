<?php

namespace App\Services;

use Generator;
use InvalidArgumentException;
use SimpleXMLElement;
use XMLReader;
use ZipArchive;

class SpreadsheetHelper
{
    /**
     * Parse an XLSX file into normalized headers and associative row entries.
     *
     * @return array{headers: list<string>, rows: list<array{line: int, data: array<string, string>}>}
     */
    public function parseXlsx(string $fullPath, callable $normalizeHeader): array
    {
        $zip = new ZipArchive;
        if ($zip->open($fullPath) !== true) {
            throw new InvalidArgumentException('Gagal membuka file Excel (.xlsx). Pastikan file tidak rusak.');
        }

        try {
            $sharedStrings = $this->readSharedStrings($zip);
            $dateStyleIndices = $this->readDateStyleIndices($zip);
            $sheetPath = $this->resolveFirstSheetPath($zip);
            $sheetXmlContent = $zip->getFromName($sheetPath);

            if ($sheetXmlContent === false) {
                throw new InvalidArgumentException('Worksheet tidak ditemukan di dalam file Excel (.xlsx).');
            }

            $sheetXml = @simplexml_load_string($sheetXmlContent);
            if (! $sheetXml instanceof SimpleXMLElement) {
                throw new InvalidArgumentException('Format XML worksheet pada file Excel tidak valid.');
            }

            $headers = [];
            $rows = [];
            $rawRows = [];

            if (isset($sheetXml->sheetData->row)) {
                foreach ($sheetXml->sheetData->row as $rowNode) {
                    $rowNum = (int) ($rowNode['r'] ?? (count($rawRows) + 1));
                    $cells = [];
                    $maxCol = -1;

                    foreach ($rowNode->c as $cellNode) {
                        $ref = (string) ($cellNode['r'] ?? '');
                        $colIndex = $ref !== '' ? $this->columnIndexFromReference($ref) : ($maxCol + 1);
                        if ($colIndex > $maxCol) {
                            $maxCol = $colIndex;
                        }
                        $cells[$colIndex] = $this->extractCellValue($cellNode, $sharedStrings, $dateStyleIndices);
                    }

                    if ($maxCol < 0) {
                        continue;
                    }

                    $denseRow = [];
                    for ($i = 0; $i <= $maxCol; $i++) {
                        $denseRow[] = trim($cells[$i] ?? '');
                    }

                    if (implode('', $denseRow) === '') {
                        continue;
                    }

                    $rawRows[] = [
                        'line' => $rowNum,
                        'values' => $denseRow,
                    ];
                }
            }

            if ($rawRows === []) {
                return ['headers' => [], 'rows' => []];
            }

            $headerRow = array_shift($rawRows);
            foreach ($headerRow['values'] as $headerValue) {
                $headers[] = (string) $normalizeHeader($headerValue);
            }

            foreach ($rawRows as $entry) {
                $assoc = [];
                foreach ($headers as $idx => $key) {
                    if ($key !== '') {
                        $assoc[$key] = $entry['values'][$idx] ?? '';
                    }
                }
                $rows[] = [
                    'line' => $entry['line'],
                    'data' => $assoc,
                ];
            }

            return [
                'headers' => $headers,
                'rows' => $rows,
            ];
        } finally {
            $zip->close();
        }
    }

    /**
     * Read only the header row of an XLSX file without parsing the whole sheet.
     *
     * @return list<string>
     */
    public function readXlsxHeaders(string $fullPath, callable $normalizeHeader): array
    {
        $rows = $this->streamXlsxDenseRows($fullPath);
        $rows->rewind();

        if (! $rows->valid()) {
            return [];
        }

        $headers = [];
        foreach ($rows->current()['values'] as $headerValue) {
            $headers[] = (string) $normalizeHeader($headerValue);
        }

        return $headers;
    }

    /**
     * Count data rows (all non-empty rows minus the header) by streaming the sheet once.
     */
    public function countXlsxDataRows(string $fullPath): int
    {
        $count = 0;
        $isHeader = true;

        foreach ($this->streamXlsxDenseRows($fullPath) as $entry) {
            if ($isHeader) {
                $isHeader = false;

                continue;
            }

            $count++;
        }

        return $count;
    }

    /**
     * Stream XLSX data rows as associative entries keyed by the given headers.
     *
     * @param  list<string>  $headers
     * @return Generator<array{line: int, data: array<string, string>}>
     */
    public function iterateXlsxRows(string $fullPath, array $headers): Generator
    {
        $isHeader = true;

        foreach ($this->streamXlsxDenseRows($fullPath) as $entry) {
            if ($isHeader) {
                $isHeader = false;

                continue;
            }

            $assoc = [];
            foreach ($headers as $idx => $key) {
                if ($key !== '') {
                    $assoc[$key] = $entry['values'][$idx] ?? '';
                }
            }

            yield [
                'line' => $entry['line'],
                'data' => $assoc,
            ];
        }
    }

    /**
     * Stream non-empty worksheet rows (header row included as the first row)
     * as dense value lists without loading the whole sheet into memory.
     *
     * @return Generator<array{line: int, values: list<string>}>
     */
    private function streamXlsxDenseRows(string $fullPath): Generator
    {
        $zip = new ZipArchive;
        if ($zip->open($fullPath) !== true) {
            throw new InvalidArgumentException('Gagal membuka file Excel (.xlsx). Pastikan file tidak rusak.');
        }

        try {
            $sharedStrings = $this->readSharedStrings($zip);
            $dateStyleIndices = $this->readDateStyleIndices($zip);
            $sheetPath = $this->resolveFirstSheetPath($zip);

            $reader = @XMLReader::open('zip://'.str_replace('\\', '/', $fullPath).'#'.$sheetPath);
            if ($reader === false) {
                throw new InvalidArgumentException('Worksheet tidak ditemukan di dalam file Excel (.xlsx).');
            }

            try {
                $inRow = false;
                $rowDepth = -1;
                $rowIndex = 0;
                $rowNumber = 0;
                $cells = [];
                $maxCol = -1;

                $cellDepth = null;
                $cellCol = -1;
                $cellType = '';
                $cellStyle = null;
                $cellValue = '';
                $cellInlineText = '';
                $inlineDepth = null;

                while ($reader->read()) {
                    if ($reader->nodeType === XMLReader::ELEMENT && $reader->localName === 'row' && ! $inRow) {
                        $inRow = true;
                        $rowDepth = $reader->depth;
                        $rowIndex++;
                        $rowNumber = (int) ($reader->getAttribute('r') ?? 0) ?: $rowIndex;
                        $cells = [];
                        $maxCol = -1;
                        $cellDepth = null;
                        $inlineDepth = null;

                        if ($reader->isEmptyElement) {
                            $inRow = false;
                        }

                        continue;
                    }

                    if (! $inRow) {
                        continue;
                    }

                    if ($reader->nodeType === XMLReader::ELEMENT && $reader->localName === 'c' && $cellDepth === null) {
                        $cellDepth = $reader->depth;
                        $ref = (string) ($reader->getAttribute('r') ?? '');
                        $cellCol = $ref !== '' ? $this->columnIndexFromReference($ref) : $maxCol + 1;
                        $cellType = (string) ($reader->getAttribute('t') ?? '');
                        $style = $reader->getAttribute('s');
                        $cellStyle = $style === null ? null : (int) $style;
                        $cellValue = '';
                        $cellInlineText = '';

                        if ($reader->isEmptyElement) {
                            $cells[$cellCol] = '';
                            $maxCol = max($maxCol, $cellCol);
                            $cellDepth = null;
                        }

                        continue;
                    }

                    if ($cellDepth !== null) {
                        if ($reader->nodeType === XMLReader::ELEMENT && $reader->localName === 'is') {
                            $inlineDepth = $reader->depth;
                        } elseif ($reader->nodeType === XMLReader::ELEMENT && $reader->localName === 'v') {
                            $cellValue = $reader->readString();
                        } elseif ($reader->nodeType === XMLReader::ELEMENT && $reader->localName === 't' && $inlineDepth !== null) {
                            $cellInlineText .= $reader->readString();
                        } elseif ($reader->nodeType === XMLReader::END_ELEMENT && $reader->localName === 'is' && $inlineDepth === $reader->depth) {
                            $inlineDepth = null;
                        } elseif ($reader->nodeType === XMLReader::END_ELEMENT && $reader->depth === $cellDepth) {
                            $cells[$cellCol] = $this->xlsxCellValue($cellType, $cellStyle, $cellValue, $cellInlineText, $sharedStrings, $dateStyleIndices);
                            $maxCol = max($maxCol, $cellCol);
                            $cellDepth = null;
                            $inlineDepth = null;
                        }

                        continue;
                    }

                    if ($reader->nodeType === XMLReader::END_ELEMENT && $reader->depth === $rowDepth) {
                        $inRow = false;

                        if ($maxCol < 0) {
                            continue;
                        }

                        $values = [];
                        for ($i = 0; $i <= $maxCol; $i++) {
                            $values[] = trim($cells[$i] ?? '');
                        }

                        if (implode('', $values) === '') {
                            continue;
                        }

                        yield [
                            'line' => $rowNumber,
                            'values' => $values,
                        ];
                    }
                }
            } finally {
                $reader->close();
            }
        } finally {
            $zip->close();
        }
    }

    /**
     * @param  list<string>  $sharedStrings
     * @param  array<int, true>  $dateStyleIndices
     */
    private function xlsxCellValue(
        string $type,
        ?int $styleIndex,
        string $rawValue,
        string $inlineText,
        array $sharedStrings,
        array $dateStyleIndices,
    ): string {
        if ($type === 's') {
            return $sharedStrings[(int) $rawValue] ?? '';
        }

        if ($type === 'inlineStr') {
            return $inlineText;
        }

        if ($rawValue === '') {
            return '';
        }

        if ($type === '' && is_numeric($rawValue) && $styleIndex !== null && isset($dateStyleIndices[$styleIndex])) {
            $serial = (float) $rawValue;
            if ($serial > 25569) {
                $timestamp = (int) round(($serial - 25569) * 86400);

                return gmdate('Y-m-d', $timestamp);
            }
        }

        return $rawValue;
    }

    /**
     * Build a valid .xlsx binary string from headers and sample rows.
     *
     * @param  list<string>  $headers
     * @param  list<list<string>>  $sampleRows
     */
    public function buildXlsxBinary(array $headers, array $sampleRows): string
    {
        $tempFile = tempnam(sys_get_temp_dir(), 'samari_xlsx_');
        if ($tempFile === false) {
            throw new InvalidArgumentException('Gagal membuat file sementara untuk template Excel.');
        }

        $zip = new ZipArchive;
        if ($zip->open($tempFile, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            @unlink($tempFile);
            throw new InvalidArgumentException('Gagal menginisialisasi arsip Excel (.xlsx).');
        }

        try {
            $zip->addFromString('[Content_Types].xml', $this->contentTypesXml());
            $zip->addFromString('_rels/.rels', $this->rootRelsXml());
            $zip->addFromString('xl/workbook.xml', $this->workbookXml());
            $zip->addFromString('xl/_rels/workbook.xml.rels', $this->workbookRelsXml());
            $zip->addFromString('xl/styles.xml', $this->stylesXml());
            $zip->addFromString('xl/worksheets/sheet1.xml', $this->worksheetXml($headers, $sampleRows));
            $zip->close();

            $binary = file_get_contents($tempFile);
            if ($binary === false) {
                throw new InvalidArgumentException('Gagal membaca hasil file template Excel.');
            }

            return $binary;
        } finally {
            if (is_file($tempFile)) {
                @unlink($tempFile);
            }
        }
    }

    /**
     * @return list<string>
     */
    private function readSharedStrings(ZipArchive $zip): array
    {
        $content = $zip->getFromName('xl/sharedStrings.xml');
        if ($content === false) {
            return [];
        }

        $xml = @simplexml_load_string($content);
        if (! $xml instanceof SimpleXMLElement) {
            return [];
        }

        $strings = [];
        foreach ($xml->si as $si) {
            if (isset($si->t)) {
                $strings[] = (string) $si->t;
            } elseif (isset($si->r)) {
                $parts = [];
                foreach ($si->r as $run) {
                    $parts[] = (string) ($run->t ?? '');
                }
                $strings[] = implode('', $parts);
            } else {
                $strings[] = '';
            }
        }

        return $strings;
    }

    /**
     * @return array<int, true>
     */
    private function readDateStyleIndices(ZipArchive $zip): array
    {
        $content = $zip->getFromName('xl/styles.xml');
        if ($content === false) {
            return [];
        }

        $xml = @simplexml_load_string($content);
        if (! $xml instanceof SimpleXMLElement) {
            return [];
        }

        $customDateNumFmts = [];
        if (isset($xml->numFmts->numFmt)) {
            foreach ($xml->numFmts->numFmt as $numFmt) {
                $id = (int) ($numFmt['numFmtId'] ?? 0);
                $code = strtolower((string) ($numFmt['formatCode'] ?? ''));
                if ($id > 0 && preg_match('/[ymd]/', $code) === 1) {
                    $customDateNumFmts[$id] = true;
                }
            }
        }

        $dateStyles = [];
        if (isset($xml->cellXfs->xf)) {
            $idx = 0;
            foreach ($xml->cellXfs->xf as $xf) {
                $numFmtId = (int) ($xf['numFmtId'] ?? 0);
                $isBuiltInDate = ($numFmtId >= 14 && $numFmtId <= 22) || ($numFmtId >= 45 && $numFmtId <= 47);
                if ($isBuiltInDate || isset($customDateNumFmts[$numFmtId])) {
                    $dateStyles[$idx] = true;
                }
                $idx++;
            }
        }

        return $dateStyles;
    }

    private function resolveFirstSheetPath(ZipArchive $zip): string
    {
        if ($zip->locateName('xl/worksheets/sheet1.xml') !== false) {
            return 'xl/worksheets/sheet1.xml';
        }

        for ($i = 0; $i < $zip->numFiles; $i++) {
            $name = $zip->getNameIndex($i);
            if ($name !== false && str_starts_with($name, 'xl/worksheets/sheet') && str_ends_with($name, '.xml')) {
                return $name;
            }
        }

        return 'xl/worksheets/sheet1.xml';
    }

    /**
     * @param  list<string>  $sharedStrings
     * @param  array<int, true>  $dateStyleIndices
     */
    private function extractCellValue(
        SimpleXMLElement $cellNode,
        array $sharedStrings,
        array $dateStyleIndices,
    ): string {
        $type = (string) ($cellNode['t'] ?? '');

        if ($type === 's') {
            $idx = (int) ($cellNode->v ?? -1);

            return $sharedStrings[$idx] ?? '';
        }

        if ($type === 'inlineStr') {
            if (isset($cellNode->is->t)) {
                return (string) $cellNode->is->t;
            }
            if (isset($cellNode->is->r)) {
                $parts = [];
                foreach ($cellNode->is->r as $run) {
                    $parts[] = (string) ($run->t ?? '');
                }

                return implode('', $parts);
            }

            return '';
        }

        $rawValue = isset($cellNode->v) ? (string) $cellNode->v : '';
        if ($rawValue === '') {
            return '';
        }

        if ($type === '' && is_numeric($rawValue) && isset($cellNode['s'])) {
            $styleIndex = (int) $cellNode['s'];
            if (isset($dateStyleIndices[$styleIndex])) {
                $serial = (float) $rawValue;
                if ($serial > 25569) {
                    $timestamp = (int) round(($serial - 25569) * 86400);

                    return gmdate('Y-m-d', $timestamp);
                }
            }
        }

        return $rawValue;
    }

    private function columnIndexFromReference(string $ref): int
    {
        $letters = preg_replace('/[^A-Z]/', '', strtoupper($ref)) ?? '';
        $index = 0;
        $len = strlen($letters);

        for ($i = 0; $i < $len; $i++) {
            $index = ($index * 26) + (ord($letters[$i]) - ord('A') + 1);
        }

        return max(0, $index - 1);
    }

    private function columnLetter(int $index): string
    {
        $letter = '';
        $num = $index + 1;
        while ($num > 0) {
            $mod = ($num - 1) % 26;
            $letter = chr(65 + $mod).$letter;
            $num = intdiv($num - 1, 26);
        }

        return $letter;
    }

    private function contentTypesXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            .'<Default Extension="xml" ContentType="application/xml"/>'
            .'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            .'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            .'<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
            .'</Types>';
    }

    private function rootRelsXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            .'</Relationships>';
    }

    private function workbookXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            .'<sheets><sheet name="Template" sheetId="1" r:id="rId1"/></sheets>'
            .'</workbook>';
    }

    private function workbookRelsXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            .'<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
            .'</Relationships>';
    }

    private function stylesXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            .'<fonts count="2">'
            .'<font><sz val="11"/><name val="Calibri"/></font>'
            .'<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
            .'</fonts>'
            .'<fills count="3">'
            .'<fill><patternFill patternType="none"/></fill>'
            .'<fill><patternFill patternType="gray125"/></fill>'
            .'<fill><patternFill patternType="solid"><fgColor rgb="FF1E9E44"/></patternFill></fill>'
            .'</fills>'
            .'<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
            .'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
            .'<cellXfs count="2">'
            .'<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
            .'<xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"/>'
            .'</cellXfs>'
            .'</styleSheet>';
    }

    /**
     * Opening part of a worksheet (workbook namespace, column widths, sheetData open).
     * Pair with worksheetRowXml() per row and worksheetFooterXml() to stream large sheets.
     *
     * @param  list<string>  $headers
     */
    public function worksheetHeaderXml(array $headers): string
    {
        $colCount = count($headers);

        $colsXml = '<cols>';
        for ($i = 0; $i < $colCount; $i++) {
            $colNum = $i + 1;
            $colsXml .= "<col min=\"{$colNum}\" max=\"{$colNum}\" width=\"22\" customWidth=\"1\"/>";
        }
        $colsXml .= '</cols>';

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            .$colsXml
            .'<sheetData>';
    }

    /**
     * A single worksheet row. Values are written as inline strings.
     *
     * @param  list<string>  $values
     */
    public function worksheetRowXml(int $rowNumber, array $values, bool $isHeader = false): string
    {
        $style = $isHeader ? ' s="1"' : ' s="0"';

        $xml = "<row r=\"{$rowNumber}\">";
        foreach ($values as $colIdx => $val) {
            $ref = $this->columnLetter($colIdx).$rowNumber;
            $escaped = htmlspecialchars($val, ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $xml .= "<c r=\"{$ref}\" t=\"inlineStr\"{$style}><is><t>{$escaped}</t></is></c>";
        }
        $xml .= '</row>';

        return $xml;
    }

    public function worksheetFooterXml(): string
    {
        return '</sheetData></worksheet>';
    }

    /**
     * Zip the minimal XLSX package, taking the first worksheet from a file on disk
     * (so arbitrarily large sheets can be streamed without holding them in memory).
     */
    public function zipWithSheetFile(string $sheetFilePath, string $zipPath): void
    {
        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new InvalidArgumentException('Gagal membuat arsip Excel (.xlsx) hasil export.');
        }

        $closed = false;

        try {
            $zip->addFromString('[Content_Types].xml', $this->contentTypesXml());
            $zip->addFromString('_rels/.rels', $this->rootRelsXml());
            $zip->addFromString('xl/workbook.xml', $this->workbookXml());
            $zip->addFromString('xl/_rels/workbook.xml.rels', $this->workbookRelsXml());
            $zip->addFromString('xl/styles.xml', $this->stylesXml());
            $zip->addFile($sheetFilePath, 'xl/worksheets/sheet1.xml');
            $zip->close();
            $closed = true;
        } finally {
            if (! $closed) {
                @$zip->close();
            }
        }
    }

    /**
     * @param  list<string>  $headers
     * @param  list<list<string>>  $sampleRows
     */
    private function worksheetXml(array $headers, array $sampleRows): string
    {
        $xml = $this->worksheetHeaderXml($headers);
        $xml .= $this->worksheetRowXml(1, $headers, true);

        $rowNumber = 1;
        foreach ($sampleRows as $values) {
            $rowNumber++;
            $xml .= $this->worksheetRowXml($rowNumber, $values, false);
        }

        $xml .= $this->worksheetFooterXml();

        return $xml;
    }
}
