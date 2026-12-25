const LONG_ENDING = /^(.+?)(saurus|therium|pithecus|ceratops|rhinosaurus)$/i;

export default function DinoName({ name, className }) {
  const parts = LONG_ENDING.exec(name);

  return (
    <span className={className}>
      {parts ? (
        <>
          {parts[1]}
          <wbr />
          {parts[2]}
        </>
      ) : (
        name
      )}
    </span>
  );
}
