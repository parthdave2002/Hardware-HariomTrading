import ResourceManager from "@/components/ResourceManager";

export default function Page() {
  return (
    <ResourceManager
      title="Brands" endpoint="brands" noun="brand"
      fields={[
        { name: "name", label: "Brand name", type: "text", required: true },
        { name: "image", label: "Logo", type: "image", folder: "brands" },
        { name: "isActive", label: "Show on website", type: "checkbox" },
      ]}
      columns={[{ key: "image", label: "Logo", type: "image" }, { key: "name", label: "Name" }, { key: "isActive", label: "Status", type: "bool" }]}
    />
  );
}
