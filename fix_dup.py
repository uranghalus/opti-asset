import re

path = 'app/Http/Controllers/AssetController.php'
src = open(path).read()

def method_span(src, name, occurrence=0):
    spans = []
    for m in re.finditer(r'(?:private|protected|public)\s+function\s+' + re.escape(name) + r'\s*\(', src):
        line_start = src.rfind('\n', 0, m.start()) + 1
        brace = src.find('{', m.end())
        depth = 0
        i = brace
        while i < len(src):
            c = src[i]
            if c == '{':
                depth += 1
            elif c == '}':
                depth -= 1
                if depth == 0:
                    end = i + 1
                    break
            i += 1
        spans.append((line_start, end))
    return spans

# Remove duplicate serializeBrowseGroup definitions, keep the first.
spans = method_span(src, 'serializeBrowseGroup')
print("serializeBrowseGroup occurrences:", len(spans))
# Remove from last to first (skip index 0)
for s, e in sorted(spans, reverse=True)[:-1] if len(spans) > 1 else []:
    # also trim preceding docblock if directly above
    pre = src[:s]
    # remove trailing docblock /** ... */ immediately before
    stripped = pre.rstrip()
    if stripped.endswith('*/'):
        dstart = stripped.rfind('/**')
        if dstart != -1 and stripped[dstart:].strip().startswith('/**'):
            # ensure only whitespace between dstart and method
            s = dstart
    src = src[:s] + src[e:]

open(path, 'w').write(src)

# report remaining
for name in ['buildBrowseTree','serializeBrowseGroup','serializeBrowseCategory','serializeBrowseCluster','serializeBrowseSubCluster','allowedBrowseLevels','initialFilterLevel','unclassifiedColumnForRoot','buildBreadcrumb','descendantScopeIds']:
    print(name, len(method_span(src, name)))
