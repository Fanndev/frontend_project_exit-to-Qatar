import sys

file_path = 'src/pages/admin/sections/services/page.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("const pType = selectedPkgForEdit.package_type || 'full_package';", "const pType = selectedPkgForEdit.has_visa_only ? 'visa_only' : 'full_package';")
content = content.replace("data = data.filter((s) => s.package_type === 'full_package');", "data = data.filter((s) => !s.has_visa_only);")
content = content.replace("data = data.filter((s) => s.package_type === 'visa_only');", "data = data.filter((s) => s.has_visa_only);")
content = content.replace("item.package_type === 'full_package'", "!item.has_visa_only")
content = content.replace("packageType === 'full_package'", "packageType === 'full_package'") # just in case, this is actually form state so it's correct.

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Done")
