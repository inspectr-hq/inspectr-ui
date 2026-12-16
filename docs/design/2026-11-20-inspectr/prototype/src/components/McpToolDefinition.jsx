import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell
} from '@/components/ui/table';
import { DetailSection } from './DetailSection';
import { McpCategoryIcon } from './McpCategoryBadge';
import { CodeSurface, IconButton, copyText } from './patterns';
import { Copy } from 'lucide-react';
import { pretty } from '@/fixtures';

const formatValue = (value) => (typeof value === 'string' ? value : JSON.stringify(value));
function typeLabel(schema) {
  if (schema.type) return Array.isArray(schema.type) ? schema.type.join(' | ') : schema.type;
  const alternatives = schema.anyOf || schema.oneOf;
  if (alternatives) return [...new Set(alternatives.map(typeLabel))].join(' | ');
  return schema.$ref ? 'reference' : schema.properties ? 'object' : schema.items ? 'array' : 'any';
}
function constraints(schema) {
  const labels = {
    enum: 'enum',
    const: 'const',
    format: 'format',
    default: 'default',
    minimum: 'min',
    maximum: 'max',
    exclusiveMinimum: 'exclusive min',
    exclusiveMaximum: 'exclusive max',
    multipleOf: 'multiple of',
    minLength: 'min length',
    maxLength: 'max length',
    pattern: 'pattern',
    minItems: 'min items',
    maxItems: 'max items',
    uniqueItems: 'unique items',
    minProperties: 'min properties',
    maxProperties: 'max properties',
    additionalProperties: 'additional properties'
  };
  return Object.entries(labels)
    .filter(([key]) => Object.hasOwn(schema, key))
    .map(([key, label]) => ({ label, value: formatValue(schema[key]) }));
}
function schemaCount(schema) {
  const names = Object.keys(schema?.properties || {});
  return {
    total: names.length,
    required: names.filter((name) => schema.required?.includes(name)).length
  };
}
function countLabel(schema, unit) {
  const { total, required } = schemaCount(schema);
  return `${total} ${unit}${total === 1 ? '' : 's'}${required ? ` · ${required} required` : ''}`;
}
function DefinitionSchema({ tool, schema, kind }) {
  if (!schema || typeof schema !== 'object') return null;
  const fields = Object.entries(schema.properties || {});
  return (
    <DetailSection
      headingLevel={4}
      title={kind + ' schema'}
      regionLabel={tool.name + ' ' + kind.toLowerCase() + ' schema'}
      defaultOpen={kind === 'Input'}
      badge={<Badge variant="secondary">{countLabel(schema, 'field')}</Badge>}
      copy={schema}
      copyWhenClosed
      copyLabel={`Copy ${tool.name} ${kind.toLowerCase()} schema`}
    >
      <Tabs
        defaultValue={fields.length ? 'fields' : 'raw'}
        className="mcp-output-tabs mcp-schema-tabs"
      >
        <TabsList
          variant="line"
          aria-label={tool.name + ' ' + kind.toLowerCase() + ' schema representation'}
        >
          {fields.length > 0 && <TabsTrigger value="fields">Fields</TabsTrigger>}
          <TabsTrigger value="raw">Raw schema</TabsTrigger>
        </TabsList>
        {fields.length > 0 && (
          <TabsContent value="fields">
            <Table
              aria-label={tool.name + ' ' + kind.toLowerCase() + ' schema'}
              className="detail-data-table tool-parameter-table"
            >
              <TableHeader>
                <TableRow>
                  <TableHead>Parameter</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description and constraints</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fields.map(([name, definition]) => {
                  const field =
                    typeof definition === 'object' && definition !== null ? definition : {};
                  return (
                    <TableRow key={name}>
                      <TableCell>
                        <code>{name}</code>
                        {schema.required?.includes(name) && (
                          <Badge variant="destructive">Required</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <code>{typeLabel(field)}</code>
                      </TableCell>
                      <TableCell>
                        {field.description && (
                          <p className="tool-field-description">{field.description}</p>
                        )}
                        <dl className="tool-constraints">
                          {constraints(field).map(({ label, value }) => (
                            <div key={label}>
                              <dt>{label}</dt>
                              <dd>
                                <code>{value}</code>
                              </dd>
                            </div>
                          ))}
                        </dl>
                        {(field.properties || field.items || field.$ref) && (
                          <span className="tool-nested-hint">
                            Nested definition available in Raw schema
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TabsContent>
        )}
        <TabsContent value="raw">
          <CodeSurface value={schema} />
        </TabsContent>
      </Tabs>
    </DetailSection>
  );
}
export function McpToolDefinition({ tool }) {
  const annotation = tool.annotations || {};
  const title = tool.title || annotation.title || tool.name;
  const metadata = tool._meta || tool.metadata;
  const hasMetadata = metadata && typeof metadata === 'object';
  return (
    <article className="mcp-tool-definition" aria-label={title}>
      <header className="tool-definition-heading">
        <div>
          <h3>
            <McpCategoryIcon category="tool" />
            {title}
          </h3>
          {title !== tool.name && <code>{tool.name}</code>}
        </div>
        <IconButton
          variant="ghost"
          label={'Copy ' + tool.name + ' definition'}
          icon={Copy}
          onClick={() => copyText(pretty(tool), 'Tool definition copied')}
        />
      </header>
      <div className="tool-annotation-badges" aria-label="Tool annotations">
        {annotation.readOnlyHint && <Badge variant="protocol">Read-only</Badge>}
        {annotation.destructiveHint && !annotation.readOnlyHint && (
          <Badge variant="destructive">Destructive</Badge>
        )}
        {annotation.idempotentHint && <Badge variant="success">Idempotent</Badge>}
        {annotation.openWorldHint && <Badge variant="stream">Open world</Badge>}
        <Badge variant="secondary">
          {schemaCount(tool.inputSchema).total
            ? countLabel(tool.inputSchema, 'parameter')
            : 'No parameters'}
        </Badge>
      </div>
      {tool.description && <p className="tool-description">{tool.description}</p>}
      <DefinitionSchema tool={tool} schema={tool.inputSchema} kind="Input" />
      <DefinitionSchema tool={tool} schema={tool.outputSchema} kind="Output" />
      {hasMetadata && (
        <DetailSection
          headingLevel={4}
          title="Metadata"
          regionLabel={tool.name + ' metadata'}
          defaultOpen={false}
          badge={<Badge variant="secondary">{Object.keys(metadata).length} keys</Badge>}
          copy={metadata}
          copyWhenClosed
          copyLabel={'Copy ' + tool.name + ' metadata'}
        >
          <CodeSurface value={metadata} />
        </DetailSection>
      )}
      {Object.keys(annotation).length > 0 && (
        <DetailSection
          headingLevel={4}
          title="Annotations"
          regionLabel={tool.name + ' annotations'}
          defaultOpen={false}
          copy={annotation}
          copyWhenClosed
          copyLabel={'Copy ' + tool.name + ' annotations'}
        >
          <CodeSurface value={annotation} />
        </DetailSection>
      )}
    </article>
  );
}
