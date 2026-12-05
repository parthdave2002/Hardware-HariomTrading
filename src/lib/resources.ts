import { Category } from "@/models/Category";
import { Brand } from "@/models/Brand";
import { Banner } from "@/models/Banner";
import { slugify } from "@/lib/utils";
import { destroyAsset } from "@/lib/cloudinary";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Resource = {
  model: any;
  sort: Record<string, 1 | -1>;
  prepare?: (data: any, id?: string) => Promise<any>;
};

export const RESOURCES: Record<string, Resource> = {
  categories: {
    model: Category,
    sort: { sortOrder: 1, name: 1 },
    async prepare(data) {
      if (data.name) data.slug = data.slug || slugify(data.name);
      if (data.parent) {
        const parent = await Category.findById(data.parent).lean<any>();
        data.ancestors = parent ? [...(parent.ancestors || []), parent._id] : [];
      } else {
        data.parent = null;
        data.ancestors = [];
      }
      return data;
    },
  },
  brands: {
    model: Brand,
    sort: { name: 1 },
    async prepare(data) {
      if (data.name) data.slug = data.slug || slugify(data.name);
      return data;
    },
  },
  banners: { model: Banner, sort: { sortOrder: 1, createdAt: -1 } },
};

export async function cleanupImage(doc: any) {
  if (doc?.image?.publicId) await destroyAsset(doc.image.publicId).catch(() => {});
}
