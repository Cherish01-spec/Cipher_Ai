export default function Brand({
  symbol = false,
  decorative = false,
  size = 32,
}) {
  return (
    <img
      className={symbol ? "brand-symbol" : "brand"}
      src={symbol ? "/cipher.svg" : "/brand/horizontal-dark.svg"}
      width={symbol ? 104 : 176}
      height={symbol ? 120 : 40}
      style={symbol ? { height: size } : undefined}
      alt={decorative ? "" : "Cipher AI"}
    />
  );
}
