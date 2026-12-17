import React from "react";
import Card from "@/components/ui/Card";
import Simple from "./Simple";
import SimpleTooltip from "./SimpleTooltip";
import MultiValidation from "./multiple-rules";
import ValidationTypes from "./validation-types";

const FormValidation = () => {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <Card title="Simple Form Validation">
        <Simple />
      </Card>
      <Card title="Simple Form Validation With Tooltip">
        <SimpleTooltip />
      </Card>
      <div className="col-span-1 xl:col-span-2">
        <Card title="Validating Multiple Rules">
          <MultiValidation />
        </Card>
      </div>{" "}
      <div className="col-span-1 xl:col-span-2">
        <Card title="Validation Types">
          <ValidationTypes />
        </Card>
      </div>
    </div>
  );
};

export default FormValidation;
