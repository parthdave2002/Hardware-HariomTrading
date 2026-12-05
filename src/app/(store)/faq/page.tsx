import FaqBrowse from "@/components/FaqBrowse";

export const metadata = {
  title: "Frequently asked questions",
  description: "Answers about product sizing, materials, delivery, orders, and contacting Hariom Trading Co.",
};

export default function FaqPage() {
  return <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8"><FaqBrowse /></div>;
}
