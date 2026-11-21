import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "./icons";

const U = "https://beyondzasya.com/wp-content/uploads/2025/09";

type VratType = {
  title: string;
  /** Trusted HTML (live copy, includes a leading <strong>). */
  desc: string;
  href: string;
  img: string;
  imgSize: [number, number];
  /** Card background, border, title colour and button gradient (all from the live Elementor CSS). */
  bg: string;
  border: string;
  color: string;
  button: [string, string];
  titleSize: number;
};

const TYPES: VratType[] = [
  {
    title: "साप्ताहिक व्रत कथाएँ",
    desc: "सनातन धर्म में सप्ताह के प्रत्येक दिन किसी न किसी देवी-देवता को समर्पित है। साप्ताहिक व्रत रखने से भक्तों को मनोवांछित फल, सुख-समृद्धि और मोक्ष की प्राप्ति होती है।",
    href: "/weekly-vrat-katha",
    img: `${U}/fa5705a7-5e78-4b69-87c3-ae0162e977b9.png`,
    imgSize: [448, 432],
    bg: "#FDF4E7",
    border: "#F3D097",
    color: "#C55016",
    button: ["#EA8800", "#CC4D02"],
    titleSize: 25,
  },
  {
    title: "मासिक व्रत कथाएँ",
    desc: "<strong>मासिक व्रत कथाएँ</strong> हिंदू धर्म में प्रत्येक माह किए जाने वाले विभिन्न व्रतों की पौराणिक कथाओं, धार्मिक महत्व और पूजा-विधि का संग्रह हैं। धार्मिक महत्व और पूजा-विधि का संग्रह हैं।",
    href: "/masik-vrat-katha",
    img: `${U}/001.png`,
    imgSize: [1024, 1024],
    bg: "#FCF3F0",
    border: "#E9D4E6",
    color: "#65168D",
    button: ["#A256A3", "#5F197B"],
    titleSize: 24,
  },
  {
    title: "अमावस्या व्रत कथाएँ",
    desc: "<strong>अमावस्या व्रत कथाएँ</strong> अमावस्या तिथि से जुड़ी पवित्र धार्मिक कथाओं का संग्रह हैं, जिनका पाठ और श्रवण विशेष पुण्यदायक माना जाता है।",
    href: "/amavasya-vrat-katha",
    img: `${U}/Image-with-transparent-bg-Edited.png`,
    imgSize: [424, 407],
    bg: "#F4F0D6",
    border: "#E1E2C0",
    color: "#466D1E",
    button: ["#92AA31", "#4E7317"],
    titleSize: 26,
  },
  {
    title: "विशेष पर्वों पर व्रत कथाएँ",
    desc: "<strong>विशेष पर्वों पर व्रत कथाएँ</strong> प्रमुख धार्मिक त्योहारों और पावन पर्वों से संबंधित पवित्र कथाओं का संग्रह हैं।",
    href: "/special-festivals-vrat-katha",
    img: `${U}/Image-with-transparent-bg-Edited-1.png`,
    imgSize: [430, 449],
    bg: "#FDF4E7",
    border: "#F6DBC5",
    color: "#CA3A0F",
    button: ["#EA8800", "#CC4D02"],
    titleSize: 24,
  },
  {
    title: "नवरात्रि की दैनिक कथाएँ",
    desc: "नवरात्रि के नौ दिनों में मां दुर्गा के नौ स्वरूपों की पूजा की जाती है। प्रत्येक दिन की कथा देवी के अलग-अलग रूप, उनकी महिमा, भक्तों पर कृपा और बुराइयों के नाश का वर्णन करती है।",
    href: "/navratri-vrat-katha",
    img: `${U}/47b43e27-8a59-4e66-88ef-cb898e780059-Edited.png`,
    imgSize: [313, 391],
    bg: "#FDF9F3",
    border: "#A3C3C4",
    color: "#2D7077",
    button: ["#2E727B", "#2D7077"],
    titleSize: 24,
  },
  {
    title: "विशेष साधना व्रत कथाएँ",
    desc: "विशेष साधना व्रत कथाएँ विभिन्न देवी-देवताओं की आराधना, तप, मंत्र-जप और व्रतों की महिमा का वर्णन करती हैं। व्रतों की महिमा का वर्णन करती हैं।",
    href: "/special-sadhana-vrat-katha",
    img: `${U}/47b43e27-8a59-4e66-88ef-cb898e780059-Edited-1.png`,
    imgSize: [399, 425],
    bg: "#F5EFF7",
    border: "#CBB2D9",
    color: "#582287",
    button: ["#A659A6", "#582287"],
    titleSize: 24,
  },
];

/** The six coloured vrat-type cards of the live vrat katha landing page (2 columns on desktop). */
export function VratTypeCards() {
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-10 pt-6 sm:grid-cols-2">
      {TYPES.map((t) => (
        <li key={t.href}>
          <article
            style={{ backgroundColor: t.bg, borderColor: t.border, boxShadow: `0 0 10px 0 ${t.border}` }}
            className="group relative grid h-full grid-cols-[32%_minmax(0,1fr)] items-center gap-x-3 rounded-[15px] border-[3px] px-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bz-saffron"
          >
            <div className="flex items-center justify-center py-4">
              <Image
                src={t.img}
                alt=""
                width={t.imgSize[0]}
                height={t.imgSize[1]}
                sizes="140px"
                className="h-auto w-full max-w-[120px] motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong group-hover:scale-[1.04]"
              />
            </div>
            <div className="flex min-w-0 flex-col items-start gap-1.5 py-5 pr-2">
              <h3 className="font-body font-semibold leading-snug" style={{ color: t.color, fontSize: t.titleSize }}>
                {t.title}
              </h3>
              <p className="text-base leading-normal text-black" dangerouslySetInnerHTML={{ __html: t.desc }} />
              <Link
                href={t.href}
                style={{ backgroundImage: `linear-gradient(180deg, ${t.button[0]} 0%, ${t.button[1]} 100%)` }}
                className="mt-2 inline-flex min-h-11 items-center gap-3 rounded-full px-[25px] py-2.5 text-base text-white active:scale-[0.97] motion-safe:transition-[scale,filter] motion-safe:duration-150 motion-safe:ease-out-strong hover:brightness-110 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
              >
                और पढ़ें <ChevronRight className="size-3" />
              </Link>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
