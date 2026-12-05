import ResourceManager from "@/components/ResourceManager";

export default function Page() {
  return (
    <ResourceManager
      title="Categories and subcategories" endpoint="categories" noun="category"
      fields={[
        { name: "name", label: "Name", type: "text", required: true },
        { name: "parent", label: "Parent category", type: "select", optionsFrom: "categories", onlyTopLevel: true, help: "Leave empty for a main category. Choose a parent to make this a subcategory." },
        { name: "image", label: "Image", type: "image", folder: "categories" },
        { name: "sortOrder", label: "Sort order (lower shows first)", type: "number" },
        { name: "isActive", label: "Show on website", type: "checkbox" },
      ]}
      columns={[
        { key: "image", label: "Image", type: "image" }, { key: "name", label: "Name" },
        { key: "parent", label: "Parent", type: "ref", refFrom: "categories" }, { key: "sortOrder", label: "Order" }, { key: "isActive", label: "Status", type: "bool" },
      ]}
    />
  );
}
