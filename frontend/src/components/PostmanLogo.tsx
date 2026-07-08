/** Official Postman icon: https://voyager.postman.com/logo/postman-logo-icon-orange.svg */
const POSTMAN_LOGO_SRC = "/postman-logo-icon-orange.svg";

export default function PostmanLogo({
  size = 24,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={POSTMAN_LOGO_SRC}
      alt="Postman"
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size, display: "block" }}
    />
  );
}
