// src/utils/formatXml.js
import xmlFormatter from 'xml-formatter';

/**
 * Formats an XML string with 4-space indents.
 */
export function formatXML(xml) {
  try {
    return xmlFormatter(xml, {
      strictMode: true, // Preserve malformed captures instead of inventing closing elements.
      indentation: '    ', // four spaces
      collapseContent: true, // ensure children are always on new lines
      lineSeparator: '\n' // use LF
    });
  } catch {
    return xml;
  }
}
