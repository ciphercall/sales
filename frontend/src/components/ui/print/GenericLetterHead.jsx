const GenericLetterHead = ({ logo, name, line1, line2 }) => {
  return (
    <div className="hidden items-center justify-between gap-4 print:flex">
      <img src={logo} className="aspect-square w-[100px] object-cover" />

      <div className="w-auto border-b-2 text-center print:border-black-500">
        <h4 className="font-bold print:text-black-500">{name}</h4>
        <p className="text-xs print:text-black-500">{line1}</p>
        <p className="text-xs print:text-black-500">{line2}</p>
      </div>

      <div className="w-[80px]"></div>
    </div>
  );
};

export default GenericLetterHead;
