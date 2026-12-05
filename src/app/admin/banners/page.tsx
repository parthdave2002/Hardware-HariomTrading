import ResourceManager from "@/components/ResourceManager";

export default function Page() {
  return (
    <ResourceManager
      title="Hero banners" endpoint="banners" noun="banner"
      fields={[
        { name: "title", label: "Headline", type: "text", required: true },
        { name: "subtitle", label: "Supporting text", type: "textarea" },
        { name: "buttonText", label: "Button text", type: "text" },
        { name: "link", label: "Button link", type: "text", help: "Example: /products?category=faucets" },
        { name: "image", label: "Banner image", type: "image", folder: "banners", help: "Use a wide image, around 1600 × 600 px. Keep the left side calm because text sits there." },
        { name: "sortOrder", label: "Sort order", type: "number" },
        { name: "isActive", label: "Show on website", type: "checkbox" },
      ]}
      columns={[{ key: "image", label: "Image", type: "image" }, { key: "title", label: "Headline" }, { key: "sortOrder", label: "Order" }, { key: "isActive", label: "Status", type: "bool" }]}
    />
  );
}
