const NameValue = ({ name, value }) => {
  return (
    <div className="p-2">
      <div className="py-2 font-bold text-emerald-400">{name}</div>
      <div className="py-2">{value}</div>
    </div>
  );
};

export default NameValue;
