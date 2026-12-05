import re

# ---------- RoleFilterLevelTest ----------
p = 'tests/Feature/RoleFilterLevelTest.php'
s = open(p).read()
# Each of these currently asserts old roots; new root is always 'group'.
s = s.replace("$page->where('filters.initialLevel', 'cluster')", "$page->where('filters.initialLevel', 'group')")
s = s.replace("$page->where('filters.initialLevel', 'category')", "$page->where('filters.initialLevel', 'group')")
open(p, 'w').write(s)
print("RoleFilterLevelTest updated")

# ---------- BrowseTest ----------
p = 'tests/Feature/BrowseTest.php'
s = open(p).read()

# 1) classification tree level test
old1 = """            ->has('tree', 1)
            // Pohon role non-staf berakar di cluster (ADR 0001);
            // kategori/golongan hidup di level induknya.
            ->where('tree.0.level', 'cluster')
            ->where('tree.0.id', $cluster->id)
            ->where('tree.0.children.0.level', 'sub-cluster')
            ->where('tree.0.children.0.id', $subCluster->id)"""
new1 = """            ->has('tree', 1)
            // Indeks Klasifikasi berakar di Golongan (data klasifikasi aset):
            // Golongan > Kategori > Cluster > Sub-cluster.
            ->where('tree.0.level', 'group')
            ->where('tree.0.id', $group->id)
            ->where('tree.0.children.0.level', 'category')
            ->where('tree.0.children.0.id', $category->id)
            ->where('tree.0.children.0.children.0.level', 'cluster')
            ->where('tree.0.children.0.children.0.id', $cluster->id)
            ->where('tree.0.children.0.children.0.children.0.level', 'sub-cluster')
            ->where('tree.0.children.0.children.0.children.0.id', $subCluster->id)"""
assert old1 in s, "old1 not found"
s = s.replace(old1, new1)

# 2) sub-cluster breadcrumb test
old2 = """            ->has('assets.data', 1)
            // Breadcrumb berhenti di akar pohon role (cluster).
            ->has('breadcrumb', 2)
            ->where('breadcrumb.0.level', 'cluster')
            ->where('breadcrumb.0.name', 'Laptop')
            ->where('breadcrumb.1.level', 'sub-cluster')
            ->where('breadcrumb.1.name', 'Business Laptop')"""
new2 = """            ->has('assets.data', 1)
            // Breadcrumb penuh: Golongan > Kategori > Cluster > Sub-cluster.
            ->has('breadcrumb', 4)
            ->where('breadcrumb.0.level', 'group')
            ->where('breadcrumb.1.level', 'category')
            ->where('breadcrumb.2.level', 'cluster')
            ->where('breadcrumb.2.name', 'Laptop')
            ->where('breadcrumb.3.level', 'sub-cluster')
            ->where('breadcrumb.3.name', 'Business Laptop')"""
assert old2 in s, "old2 not found"
s = s.replace(old2, new2)

# 3) cluster breadcrumb test
old3 = """            ->has('assets.data', 3)
            ->has('breadcrumb', 1)
            ->where('breadcrumb.0.name', 'Laptop')
            ->where('breadcrumb.0.code', '01.01.01'));"""
new3 = """            ->has('assets.data', 3)
            ->has('breadcrumb', 3)
            ->where('breadcrumb.2.name', 'Laptop')
            ->where('breadcrumb.2.code', '01.01.01'));"""
assert old3 in s, "old3 not found"
s = s.replace(old3, new3)

# 4) multi-tenant isolation tree root
old4 = """            ->has('tree', 1)
            ->where('tree.0.code', '01.01.01'));"""
new4 = """            ->has('tree', 1)
            ->where('tree.0.level', 'group')
            ->where('tree.0.code', '01'));"""
assert old4 in s, "old4 not found"
s = s.replace(old4, new4)

open(p, 'w').write(s)
print("BrowseTest updated")
