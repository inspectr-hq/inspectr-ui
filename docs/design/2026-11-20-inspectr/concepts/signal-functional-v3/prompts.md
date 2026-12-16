# Functional revision generation prompts

Date:20 November2026. Built-in ImageGen. The requested correction preserves the chosen cobalt dark/light treatment while restoring current product controls. All images, including the incomplete intermediate light render, are preserved.

## Shared initial brief

Use case:ui-mockup. Create a realistic production-quality revised Inspectr desktop UI at1487 x1058. This is a FUNCTIONAL PARITY correction to the attached Signal Workbench color mock, not a new design direction. Keep its typography,selected-row emphasis,quiet neutral chrome,cobalt accent,operations LEFT/request details RIGHT,resizable divider and dense developer-tool feel. Actual existing Inspectr screenshot attached as functional reference. No app navigation sidebar. No browser chrome,caption,concept name,perspective,collage or decorative visuals. User likes both dark and light cobalt and requests the exact same restored controls in each.
TOP NAV:Remove the Request history dropdown entirely. Request history(active underline),Insights,Statistics,Usage,Rules,Settings are DIRECT TEXT LINKS with no enclosing select and no chevron. Keep Inspectr real brand mark/name. Far right Connected,Import,Export,Start recording idle. No menu duplicated beside nav.
LEFT operations pane~400px: small title 'Operations (4)' and Search field. A CLEAR second compact toolbar contains 'Filter & sort', 'Sync' with refresh icon, 'Delete all' with trash icon. Keep all3 visible,do not hide Sync/Deleteall in menus. Next columnheader 'Status Method Path' with named 'Query params' toggle. Four grouped rows,date20Nov2026; selected firstrow200 POST /mcp/tools/call with time13:58:00 and241ms; otherrows202 POST /webhooks/payments13:56:00/92ms,504 GET /v2/stock13:52:00/3024ms,201 POST /v1/checkouts13:48:00/184ms. EVERY ROW has visible small trailing DELETE/TRASH icon (not just hover). Thinrowdividers,readablepaths,selectedleadingcobaltline+subtletint. Bottom of LEFT pane PINNED pagination:disabled Previous,selected1,disabledNext;small'Page1of1'. Do not omit bottomfooter justbecause4items. Fine fullheightpane divider with CLEAR six-dot draggable grip aroundverticalmidpoint.
RIGHT expandedselectedoperation: POST /mcp/tools/call,200OK. Badges'MCP Tool' and'Guard Token' visible near identity. Synthetic tracedguardedMCPtoolcallstate exposes existing capabilities;don't add badges to every row. FullURLhttps://mcp.acme.test/mcp/tools/call withcopyicon. Details ACTION TOOLBAR on a distinct compact line must visibly include 'View trace', 'Export JSON', 'Copy cURL' with dropdownchevron, primary 'Replay' withdropdownchevron, Refreshicon and an up-chevron COLLAPSE control with shortlabel'Collapse'. Do not hide oromit any action to declutter,wraptoolbarifneeded. Copy/replay menus are retained,onlythe MODULE dropdownisremoved.
METADATA expanded:received20Nov2026,13:58:00;duration241ms;response1.25KB;Proxyinformationicon. A named 'Request info' disclosure shown EXPANDED witha compact2columnbreakdown:Request432B (headers270B,body162B);Response1.25KB (headers256B,body1KB). Keepfulltimestamp visible and don't substitute vague'justnow'. Showtraceid mcp-inventory-demo in smallmonotext belowmetadata ifroom. Tagsenv:staging andmcp.tool.lookup_inventory withremovecontrols.
DETAIL VIEWS:Request(active),Response,Info,MCP tabseachreadable. Belowqueryparameters0andHeaders2compactdisclosuresandRequestbodysectionwithCopybutton. ActualJSONbody:
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"lookup_inventory","arguments":{"sku":"linen-shirt","warehouse":"eu-west"}}}
Readableindentation,line numbers,sensiblecodefont. Payloadmustremainvisiblewithatleast16linesabovethefold.Noheaderboxesinsidemoreheaderboxes. Theinformationcanoccupy2-3compactrows,notgiantcards. The collapsebuttonmustbefindable. Info tab is guard/directivemetadata,notareplacementforvisiblebasicrequestinfo.
Use cleanlineiconsfromoneset,noemoji,flatneutralfills,quiet1pxdividers,6pxcontrolradii,14pxUIandcode,12pxmetadata. Headerssectionseparatedbysubtletint,notheavyloudcontainers. Colorwithoutremovingfunctionality. Do not invent AI,billing,workspaces,backendactionsornewmockingfeatures.DateanchorFriday20November2026Europe/Brussels.
Preserve the full feature set rather than interpreting 'focused screen' as permission to omit operational controls. One screen in one theme.

## Dark theme

DARK cobalt theme matching attachedselecteddarkmock:neutralgraphitecanvas#141518,panels#1B1D21,sectionheaders#23262C,borders#34373F,text#ECEEF2,supporting#A5A7AE,accent#8AABFF,darklabel#111214onprimaryReplay. Selectedrow#242C3Bwithcobaltleadingline. No cyan,nobluecastinthecanvas,nogradients,noglows. Successgreen/errorredstaylegiblewithnumeric/textlabels. ToolbarneutralexceptReplay,Deleteallsubtleredtext/icon,notlargefilledredbutton. Requestinfobreakdownflatquietinsetarea,notatallcard.

References: `../signal-palettes-v2/graphite-cobalt-dark.png` and `../../audit/08-replay-target.jpg`.

## Initial light theme attempt, incomplete

LIGHT cobalt theme matching attachedselectedlightmock:canvas#F7F8FA,panes#FFFFFF,sectionheaders#F0F2F5,borders#D8DDE5,text#20232A,supporting#60646C,cobaltaccent#2459D3withWHITEtextonReplaybutton.Selectedrow#E9EFFCwithcobaltleadingline. Fullsamefunctionalcontentasdarkcounterpart. No cyan,noteal,nobeige,nogradients,noglows. Successdarkgreenonpalegreen,errorsdarkredonpalered,alwayswithnumericcode. ToolbarneutralexceptReplay,Deleteallrestrainedredtext/iconnotlargefilledred. Finegraydividersandwhitecodecanvaswithreadabledarksyntax. ExpandedRequestinfobytebreakdownsubtlepaleneutralinset,notcardstack.

References: `../signal-palettes-v2/porcelain-cobalt-light.png` and `../../audit/08-replay-target.jpg`. This render did not carry over the requested controls. It is archived for provenance, not an accepted visual target.

## Corrected light theme edit

undefined

Reference:the complete dark functional revision, with a strict recoloring instruction so control locations match.

