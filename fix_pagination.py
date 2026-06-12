import os
import glob
import re

path = 'd:/1. Projects/ExitToQatar/frontend_project_exit-to-Qatar/src/pages/admin/sections/**/*.tsx'
files = glob.glob(path, recursive=True)

old_pattern1 = re.compile(r'const handlePagination = async \(direction: "prev" \| "next"\) => \{\s*const url = direction === "next" \? pagination\.nextUrl : pagination\.prevUrl;\s*if \(!url\) return;')

new_code1 = """const handlePagination = async (direction: "prev" | "next" | number) => {
    let url = "";
    if (direction === "next") url = pagination.nextUrl || "";
    else if (direction === "prev") url = pagination.prevUrl || "";
    else {
      const base = pagination.nextUrl || pagination.prevUrl;
      if (!base) return;
      if (base.match(/[?&]page=\d+/)) {
        url = base.replace(/([?&])page=\d+/, `\\g<1>page=${direction}`);
      } else {
        const sep = base.includes("?") ? "&" : "?";
        url = `${base}${sep}page=${direction}`;
      }
    }
    if (!url) return;"""

old_pattern2 = re.compile(r'const handlePagination = async \(direction: "prev" \| "next"\) => \{\s*const url = direction === "next" \? pagination\.nextUrl : pagination\.prevUrl;\s*if \(!url\) return;\s*toast\.info\("Pagination memerlukan dukungan server\. Data saat ini diambil dari halaman pertama\."\);\s*\};')

new_code2 = """const handlePagination = async (direction: "prev" | "next" | number) => {
    toast.info("Pagination memerlukan dukungan server. Data saat ini diambil dari halaman pertama.");
  };"""

for f in files:
    with open(f, 'r', encoding='utf-8') as file:
        content = file.read()
    
    orig_content = content
    # First replace the mock ones
    content = old_pattern2.sub(new_code2, content)
    # Then replace the real ones
    content = old_pattern1.sub(new_code1, content)
    
    if content != orig_content:
        with open(f, 'w', encoding='utf-8') as file:
            file.write(content)
        print(f'Updated {f}')
