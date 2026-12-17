import { forwardRef, useCallback, useState } from "react";
import Select from "react-select";

// Keep menus above sticky table headers without escaping a modal focus trap.
const LayeredSelect = forwardRef(function LayeredSelect(
  { styles, menuPortalTarget, menuPosition = "fixed", ...props },
  ref,
) {
  const [container, setContainer] = useState(null);
  const attach = useCallback((node) => setContainer(node), []);
  const target =
    menuPortalTarget ??
    container?.closest(
      '[data-modal-panel], [id^="headlessui-dialog-panel-"]',
    ) ??
    container?.closest('[role="dialog"]') ??
    (typeof document !== "undefined" ? document.body : undefined);
  return (
    <div ref={attach} className="min-w-0">
      <Select
        {...props}
        ref={ref}
        menuPortalTarget={target}
        menuPosition={menuPosition}
        styles={{
          ...styles,
          menuPortal: (base, state) => ({
            ...base,
            ...styles?.menuPortal?.(base, state),
            zIndex: 100000,
          }),
        }}
      />
    </div>
  );
});
export default LayeredSelect;
