# Compact original-layout revision prompts

Built-in ImageGen,20 November2026. These additional images preserve earlier references. Structural truth is the original expanded request-details screenshot; color/style truth is the selected Signal cobalt pair.

## Dark revision

Create a revised Inspectr UI mockup. Apply the user-requested visible changes, not just a recoloring. Desktop full app screenshot1487x1058. Reference1 is the ORIGINAL real app and its working request-details layout. Reference2 is a crop of that original request-details header and is the authoritative STRUCTURE for the right-side summary. Reference3 is the chosen Signal color/style direction only, NOT permission to omit controls. Produce ONE DARK theme screen, no collage or commentary.
MANDATORY LEFT CONTROL ROW: In the left operations pane about380px wide, place a Search input and THREE ICON-ONLY buttons on the SAME horizontal row immediately to its right: funnel(Filter),circular arrows(Sync),trash(Delete all). Search takes remaining space,buttons28-32pxsquare,gap6px. Do NOT show text 'Filter','Sync','Delete all' on these3buttons. Do NOT put these buttons beneath Search. Remove the whole Status/Method/Path column-heading band. A small date group20Nov2026 can share a row with a tiny Query params toggle. The request rows remain self-describing with statuscode,HTTPmethod,path,time/duration and a small trailing per-itemdeleteicon. Four rows remain,MCPfirstselected:200POST/mcp/tools/call,202POST/webhooks/payments,504GET/v2/stock,201POST/v1/checkouts. Keep bottom pagination pinned within leftpane:Previous,1,Next,Page1of1,withprevious/nextdisabled. Preserve a visible six-dot drag handle on the vertical split divider. No application sidebar.
MANDATORY RIGHT COMPACT ORIGINAL HEADER: Copy reference2's information arrangement closely. A SINGLE compact summary block approximately180-200px tall,notgiant. FIRSTROW: small 'Request Details' heading with applicable 'MCP Tool' and 'Guard Token' badges LEFT; a tightly grouped original-size action cluster RIGHT. Cluster has traceicon,download/exporticon,small 'Copy cURL' splitbutton,small 'Replay' splitbutton,refreshicon,collapsechevronicon. 28-32pxheights,4pxgaps,icons16px. No full-width toolbar beneath the heading, no huge labeledTrace/Export/Collapsebuttons. All actionsvisible in the header's first row. Under firstrow:POST/mcp/tools/call and200OK; nextlinefullURLhttps://mcp.acme.test/mcp/tools/call with copyicon; nextONEquietmetadata line'Received20Nov2026 at13:58:00 •241ms •size1.25KB' and small sizeinfo/proxyicon. Detailed size breakdown stays in a CLOSED POPOVER,NOTa contentsection. Finallya small tagrowenv:staging andmcp.tool.lookup_inventory. Do not add expanded Requestinfo,byte-sizecard or separateTraceIDrow.
Request,Response,Info,MCPtabs directly underneath thatcompactsummary. Then slimQueryparameters0,Headers2disclosuresandRequestbodywithCopyandbodycollapseicons. Payloadbeginsbyroughlyy480orhigher,withreadableline-numberedJSON:
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"lookup_inventory","arguments":{"sku":"linen-shirt","warehouse":"eu-west"}}}
TOP navigation is DIRECT links:RequestHistory(active),Insights,Statistics,Usage,Rules,Settings.No module dropdown,no chevron nexttoRequestHistory. Far-rightConnected,Import,Export,Startrecording.
VISUAL:SignalWorkbench graphite/cobalt,neutralcanvas#141518,panel#1B1D21,quietheaders#23262C,borders#34373F,text#ECEEF2,secondary#A5A7AE,cobalt#8AABFF,darklabelonReplay.Selectedrow#242C3Bwithfinecobaltleadingline.UseIBM Plex SansandMono-like14pxreadabletype.Fine1pxedges,restrained6pxradii,compactoriginalcontrolscale.Sensiblegreen/redstatuscodeswithoutcolor-onlymeaning.No gradients/gloss/glows/neon.No newfeatures.Dateanchor20November2026,Europe/Brussels.
Check before finishing:threeICONONLYbuttonsNEXTTOsearch;NOStatus/Methodheadingband;detailactionscompactinORIGINALheaderfirstrow;sizepopoverCLOSED;paginationandperrowdeleteandresizegripretained. These are the changes the user needs to SEE in this image.

Attached references: `../../audit/original-panel-review/01-original-expanded.jpg`, `../../audit/original-panel-review/02-original-expanded-header.jpg`, `../signal-palettes-v2/graphite-cobalt-dark.png`.

## Matching light edit

undefined

Attached reference:the complete new dark revision,for color conversion with matching geometry.

