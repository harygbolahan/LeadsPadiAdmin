import { cn } from "@/lib/utils"

// LeadsPadi logo mark, traced from the brand artwork (assets/). Two colourways:
//   onLight → indigo squircle (for light backgrounds)
//   onDark  → white squircle (for dark backgrounds)
// "auto" follows the app theme (.dark class).
const SQUIRCLE =
  "M181.0,436.9C137.3,434.3 99.4,428.0 69.7,418.3C37.0,407.6 24.0,391.1 13.5,347.0C-6.8,260.9 -2.5,125.4 22.5,63.7C27.5,51.6 35.6,40.6 45.1,33.3C85.5,2.2 232.6,-9.8 331.5,10.1C389.2,21.7 407.1,34.4 419.3,72.5C441.7,142.5 444.1,270.3 424.5,346.3C412.5,393.1 398.1,409.2 357.2,421.1C311.7,434.3 242.7,440.5 181.0,436.9Z"
const ROCKET =
  "M241.2,336.2C229.8,332.1 227.7,328.6 214.5,290.5C209.2,275.1 203.5,259.9 201.8,256.6C194.2,241.5 180.9,234.5 131.5,219.4C107.5,212.1 99.6,205.2 98.3,190.1C96.9,175.3 104.9,168.6 140.5,154.5C152.6,149.7 172.6,141.8 185.0,136.8C197.4,131.8 216.9,124.0 228.5,119.5C240.1,114.9 257.1,107.9 266.5,104.0C306.7,87.1 321.3,83.7 332.1,88.7C342.2,93.3 349.2,103.8 349.3,114.5C349.4,121.2 348.0,125.9 336.3,158.0C319.7,203.5 316.4,212.4 297.5,261.5C293.3,272.5 287.4,288.0 284.5,296.0C278.4,312.9 273.9,323.0 270.4,328.1C264.8,336.2 251.5,339.8 241.2,336.2ZM293.4,183.0C321.3,168.9 311.0,127.8 279.4,127.8C259.0,127.8 246.2,146.3 252.6,166.6C257.6,182.8 277.8,190.9 293.4,183.0Z"
const FLAME =
  "M96.2,351.9C88.4,349.5 87.1,338.6 92.2,318.0C92.8,315.5 93.6,313.1 94.0,312.5C94.4,311.9 95.3,308.9 96.0,305.7C96.7,302.5 97.7,299.7 98.2,299.4C98.6,299.1 99.0,298.0 99.0,296.9C99.0,295.9 99.5,295.0 100.0,295.0C100.5,295.0 101.0,294.1 101.0,292.9C101.0,291.8 102.1,289.2 103.5,287.2C104.9,285.2 106.0,283.1 106.0,282.7C106.0,280.2 118.6,266.6 121.9,265.5C123.1,265.2 124.0,264.5 124.0,264.1C124.0,262.8 128.9,261.0 132.5,261.0C134.3,261.0 137.1,260.5 138.6,260.0C141.2,259.0 149.5,259.9 154.0,261.7C154.8,262.0 156.3,262.5 157.3,262.7C162.9,263.7 173.5,273.9 177.7,282.0C182.0,290.5 181.9,306.8 177.3,315.5C171.3,327.1 159.8,336.5 143.6,343.3C127.2,350.2 104.2,354.4 96.2,351.9Z"

const INDIGO = "#12012D"
const VIOLET = "#8A5DF6"
const LAVENDER = "#E6BCFE"

type Tone = "auto" | "onLight" | "onDark"

interface BrandMarkProps {
  className?: string
  tone?: Tone
}

function Mark({
  tone,
  className,
}: {
  tone: "onLight" | "onDark"
  className?: string
}) {
  const onLight = tone === "onLight"
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 438 438"
      role="img"
      aria-label="LeadsPadi"
      className={className}
    >
      <path fill={onLight ? INDIGO : "#FFFFFF"} d={SQUIRCLE} />
      <path fill={onLight ? "#FFFFFF" : INDIGO} fillRule="evenodd" d={ROCKET} />
      <path fill={onLight ? LAVENDER : VIOLET} d={FLAME} />
    </svg>
  )
}

export function BrandMark({ className, tone = "auto" }: BrandMarkProps) {
  if (tone !== "auto") return <Mark tone={tone} className={className} />
  return (
    <>
      <Mark tone="onLight" className={cn("dark:hidden", className)} />
      <Mark tone="onDark" className={cn("hidden dark:block", className)} />
    </>
  )
}
