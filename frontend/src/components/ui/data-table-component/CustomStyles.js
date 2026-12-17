const darkMode = true;
const customStyles = {
  headCells: {
    style: {
      backgroundColor: darkMode ? "#1e293b" : "#CCC",
      borderBottom: `1px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      borderRight: `1px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      textAlign: "center",
      color: "#FFF",
      fontWeight: "600",
      fontSize: "12px",
      textAlign: "center",
      wordWrap: "break-word", // Enable text wrapping
      whiteSpace: "normal", // Allow text to wrap
      padding: "0",
    },
  },
  rows: {
    style: {
      fontSize: "12px", // Adjust text size
      wordWrap: "break-word", // Enable text wrapping
      whiteSpace: "normal", // Allow text to wrap
    },
  },
  cells: {
    style: {
      borderBottom: `1px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      borderRight: `1px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      borderLeft: `0.5px solid ${darkMode ? "#1e293b" : "#CCC"}`,
      textAlign: "center",
      wordWrap: "break-word",
      whiteSpace: "normal",
      fontSize: "12px",
      padding: "0",
    },
  },
};

export default customStyles;
