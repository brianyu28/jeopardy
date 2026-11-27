// Clue or solution text. Games can opt in to HTML (code, images, lists...).
export default function ClueText({
  text,
  html,
}: {
  text: string;
  html?: boolean;
}) {
  return html ? (
    <div dangerouslySetInnerHTML={{ __html: text }} />
  ) : (
    <>{text}</>
  );
}
