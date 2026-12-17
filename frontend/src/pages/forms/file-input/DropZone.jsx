import React, { useState } from "react";
import { useDropzone } from "react-dropzone";

// image import
import uploadSvgImage from "@/assets/images/svg/upload.svg";

const DropZone = () => {
  const [files, setFiles] = useState([]);
  const { getRootProps, getInputProps, isDragAccept } = useDropzone({
    accept: {
      "image/*": [],
    },
    onDrop: (acceptedFiles) => {
      setFiles(
        acceptedFiles.map((file) =>
          Object.assign(file, {
            preview: URL.createObjectURL(file),
          }),
        ),
      );
    },
  });
  return (
    <div>
      <div className="flex w-full flex-col items-center justify-center rounded-md border border-dashed border-secondary-500 py-[52px] text-center">
        {files.length === 0 && (
          <div {...getRootProps({ className: "dropzone" })}>
            <input className="hidden" {...getInputProps()} />
            <img src={uploadSvgImage} alt="" className="mx-auto mb-4" />
            {isDragAccept ? (
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Drop the files here ...
              </p>
            ) : (
              <p className="f text-sm text-slate-500 dark:text-slate-300">
                Drop files here or click to upload.
              </p>
            )}
          </div>
        )}
        <div className="flex space-x-4">
          {files.map((file, i) => (
            <div key={i} className="mb-4 flex-none">
              <div className="mx-auto mt-6 h-[300px] w-[300px] rounded-md">
                <img
                  src={file.preview}
                  className="block h-full w-full rounded-md object-contain"
                  onLoad={() => {
                    URL.revokeObjectURL(file.preview);
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DropZone;
