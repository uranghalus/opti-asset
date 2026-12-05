import re

p = 'tests/Feature/BrowseTest.php'
s = open(p).read()

def sub_once(pattern, repl, s, label):
    new, n = re.subn(pattern, repl, s, count=1, flags=re.DOTALL)
    print(label, "replaced:", n)
    assert n == 1, "FAILED " + label
    return new

# 1) tree level test
s = sub_once(
    r"->has\('tree', 1\)\s*\n\s*->where\('tree\.0\.level', 'cluster'\)\s*\n\s*->where\('tree\.0\.id', \$cluster->id\)\s*\n\s*->where\('tree\.0\.children\.0\.level', 'sub-cluster'\)\s*\n\s*->where\('tree\.0\.children\.0\.id', \$subCluster->id\)",
    "->has('tree', 1)\n"
    "            ->where('tree.0.level', 'group')\n"
    "            ->where('tree.0.id', $group->id)\n"
    "            ->where('tree.0.children.0.level', 'category')\n"
    "            ->where('tree.0.children.0.id', $category->id)\n"
    "            ->where('tree.0.children.0.children.0.level', 'cluster')\n"
    "            ->where('tree.0.children.0.children.0.id', $cluster->id)\n"
    "            ->where('tree.0.children.0.children.0.children.0.level', 'sub-cluster')\n"
    "            ->where('tree.0.children.0.children.0.children.0.id', $subCluster->id)",
    s, "tree-level")

# 2) sub-cluster breadcrumb (size 2 -> 4)
s = sub_once(
    r"->has\('breadcrumb', 2\)\s*\n\s*->where\('breadcrumb\.0\.level', 'cluster'\)\s*\n\s*->where\('breadcrumb\.0\.name', 'Laptop'\)\s*\n\s*->where\('breadcrumb\.1\.level', 'sub-cluster'\)\s*\n\s*->where\('breadcrumb\.1\.name', 'Business Laptop'\)",
    "->has('breadcrumb', 4)\n"
    "            ->where('breadcrumb.0.level', 'group')\n"
    "            ->where('breadcrumb.1.level', 'category')\n"
    "            ->where('breadcrumb.2.level', 'cluster')\n"
    "            ->where('breadcrumb.2.name', 'Laptop')\n"
    "            ->where('breadcrumb.3.level', 'sub-cluster')\n"
    "            ->where('breadcrumb.3.name', 'Business Laptop')",
    s, "subcluster-breadcrumb")

# 3) cluster breadcrumb (size 1 -> 3)
s = sub_once(
    r"->has\('breadcrumb', 1\)\s*\n\s*->where\('breadcrumb\.0\.name', 'Laptop'\)\s*\n\s*->where\('breadcrumb\.0\.code', '01\.01\.01'\)",
    "->has('breadcrumb', 3)\n"
    "            ->where('breadcrumb.2.name', 'Laptop')\n"
    "            ->where('breadcrumb.2.code', '01.01.01')",
    s, "cluster-breadcrumb")

# 4) multi-tenant tree root
s = sub_once(
    r"->has\('tree', 1\)\s*\n\s*->where\('tree\.0\.code', '01\.01\.01'\)",
    "->has('tree', 1)\n"
    "            ->where('tree.0.level', 'group')\n"
    "            ->where('tree.0.code', '01')",
    s, "multi-tenant")

open(p, 'w').write(s)
print("BrowseTest written")
