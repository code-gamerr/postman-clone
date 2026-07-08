const LOGO_BASE =
  "https://voyager.postman.com/logo/external/black-and-white";

/** Brand order matches postman.com logo wall */
const BRANDS = [
  { slug: "stripe", label: "Stripe" },
  { slug: "microsoft", label: "Microsoft" },
  { slug: "meta", label: "Meta" },
  { slug: "salesforce", label: "Salesforce" },
  { slug: "mastercard", label: "Mastercard" },
  { slug: "aws", label: "AWS" },
  { slug: "cover-genius", label: "Cover Genius" },
  {
    slug: "mercedes",
    label: "Mercedes-Benz",
    src: "/logos/mercedes-benz.svg",
  },
  { slug: "intuit", label: "Intuit" },
  { slug: "paypal", label: "PayPal" },
  { slug: "hubspot", label: "HubSpot" },
  { slug: "uber", label: "Uber" },
] as const;

function BrandLogo({ brand }: { brand: (typeof BRANDS)[number] }) {
  const src =
    "src" in brand && brand.src
      ? brand.src
      : `${LOGO_BASE}/${brand.slug}-company-logo-black-and-white.svg`;

  return (
    <div className="landing-logo-item" aria-label={brand.label}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`${brand.label} logo`}
        className="landing-logo-img"
        width={140}
        height={64}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

export default function LogoMarquee() {
  const loop = [...BRANDS, ...BRANDS];

  return (
    <section className="landing-logos" aria-label="Trusted by leading companies">
      <div className="landing-logos-inner">
        <div className="landing-logos-track landing-logos-scroll">
          {loop.map((brand, i) => (
            <BrandLogo key={`${brand.label}-${i}`} brand={brand} />
          ))}
        </div>
      </div>
    </section>
  );
}
