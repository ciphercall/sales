import React, { Fragment, useState, useEffect } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { toast } from "react-toastify";

import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import Tooltip from "@/components/ui/Tooltip";

const DeleteUserActivity = ({
  open,
  setOpen,
  onConfirm,
  message,
  noFade,
  disableBackdrop,
  className = "max-w-xl",
  children,
  footerContent,
  centered,
  scrollContent,
  themeClass = "bg-danger-500",
  title = "Basic Modal",
  uncontrol,
  label = "Basic Modal",
  labelClass,
  ref,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const closeModal = () => {
    setShowModal(false);
  };

  const openModal = () => {
    setShowModal(!showModal);
  };

  const returnNull = () => {
    return null;
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  };

  return (
    <>
      {uncontrol ? (
        <>
          <button
            type="button"
            onClick={openModal}
            className={`btn ${labelClass}`}
          >
            {label}
          </button>
          <Transition appear show={showModal} as={Fragment}>
            <Dialog
              as="div"
              className="relative z-[99999]"
              onClose={!disableBackdrop ? closeModal : returnNull}
            >
              {!disableBackdrop && (
                <Transition.Child
                  as={Fragment}
                  enter={noFade ? "" : "duration-300 ease-out"}
                  enterFrom={noFade ? "" : "opacity-0"}
                  enterTo={noFade ? "" : "opacity-100"}
                  leave={noFade ? "" : "duration-200 ease-in"}
                  leaveFrom={noFade ? "" : "opacity-100"}
                  leaveTo={noFade ? "" : "opacity-0"}
                >
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm backdrop-filter" />
                </Transition.Child>
              )}

              <div className="fixed inset-0 overflow-y-auto">
                <div
                  className={`flex min-h-full justify-center p-6 text-center ${
                    centered ? "items-center" : "items-start"
                  }`}
                >
                  <Transition.Child
                    as={Fragment}
                    enter={noFade ? "" : "duration-300  ease-out"}
                    enterFrom={noFade ? "" : "opacity-0 scale-95"}
                    enterTo={noFade ? "" : "opacity-100 scale-100"}
                    leave={noFade ? "" : "duration-200 ease-in"}
                    leaveFrom={noFade ? "" : "opacity-100 scale-100"}
                    leaveTo={noFade ? "" : "opacity-0 scale-95"}
                  >
                    <Dialog.Panel
                      className={`transition-alll w-full transform overflow-hidden rounded-md bg-white text-left align-middle shadow-xl dark:bg-slate-800 ${className}`}
                    >
                      <div
                        className={`relative flex justify-between overflow-hidden px-5 py-4 text-white ${themeClass}`}
                      >
                        <h2 className="text-base font-medium capitalize leading-6 tracking-wider text-white">
                          {title}
                        </h2>
                        <button onClick={closeModal} className="text-[22px]">
                          <Icon icon="heroicons-outline:x" />
                        </button>
                      </div>
                      <div
                        className={`px-6 py-8 ${
                          scrollContent ? "max-h-[400px] overflow-y-auto" : ""
                        }`}
                      >
                        {children}

                        <div className="grid grid-cols-2 gap-4">
                          <Button
                            type="button"
                            text="Update"
                            className="btn-primary"
                            onClick={() => handleConfirm()}
                          />

                          <Button
                            type="button"
                            text="Cancel"
                            className="btn-danger"
                            onClick={() => setOpen(false)}
                          />
                        </div>

                        {error ? (
                          <p className="my-2 text-lg font-bold text-red-500">
                            {error}
                          </p>
                        ) : null}
                      </div>
                      {footerContent && (
                        <div className="flex justify-end space-x-3 border-t border-slate-100 px-4 py-3 dark:border-slate-700">
                          {footerContent}
                        </div>
                      )}
                    </Dialog.Panel>
                  </Transition.Child>
                </div>
              </div>
            </Dialog>
          </Transition>
        </>
      ) : (
        <>
          <Tooltip
            content="Delete"
            placement="top"
            arrow
            animation="shift-away"
            theme="danger"
          >
            <Button
              className="btn btn-danger btn-sm"
              onClick={() => setOpen(true)}
            >
              Clear All User Activity
            </Button>
          </Tooltip>
          <Transition appear show={open} as={Fragment}>
            <Dialog
              as="div"
              className="relative z-[99999]"
              onClose={() => setOpen(false)}
            >
              <Transition.Child
                as={Fragment}
                enter={noFade ? "" : "duration-300 ease-out"}
                enterFrom={noFade ? "" : "opacity-0"}
                enterTo={noFade ? "" : "opacity-100"}
                leave={noFade ? "" : "duration-200 ease-in"}
                leaveFrom={noFade ? "" : "opacity-100"}
                leaveTo={noFade ? "" : "opacity-0"}
              >
                {!disableBackdrop && (
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm backdrop-filter" />
                )}
              </Transition.Child>

              <div className="fixed inset-0 overflow-y-auto">
                <div
                  className={`flex min-h-full justify-center p-6 text-center ${
                    centered ? "items-center" : "items-start"
                  }`}
                >
                  <Transition.Child
                    as={Fragment}
                    enter={noFade ? "" : "duration-300  ease-out"}
                    enterFrom={noFade ? "" : "opacity-0 scale-95"}
                    enterTo={noFade ? "" : "opacity-100 scale-100"}
                    leave={noFade ? "" : "duration-200 ease-in"}
                    leaveFrom={noFade ? "" : "opacity-100 scale-100"}
                    leaveTo={noFade ? "" : "opacity-0 scale-95"}
                  >
                    <Dialog.Panel
                      className={`transition-alll w-full transform overflow-hidden rounded-md bg-white text-left align-middle shadow-xl dark:bg-slate-800 ${className}`}
                    >
                      <div
                        className={`relative flex justify-between overflow-hidden px-5 py-4 text-white ${themeClass}`}
                      >
                        <h2 className="text-base font-medium capitalize leading-6 tracking-wider text-white">
                          {title}
                        </h2>
                        <button
                          onClick={() => setOpen(false)}
                          className="text-[22px]"
                        >
                          <Icon icon="heroicons-outline:x" />
                        </button>
                      </div>
                      <div
                        className={`px-6 py-8 ${
                          scrollContent ? "max-h-[400px] overflow-y-auto" : ""
                        }`}
                      >
                        {children}

                        <h6 className="mb-4">{message}</h6>

                        <div className="flex justify-center">
                          <div className="grid w-2/3 grid-cols-2 gap-4">
                            <Button
                              type="button"
                              text="Yes"
                              className="btn-primary btn-sm"
                              onClick={() => handleConfirm()}
                              disabled={loading}
                              isLoading={loading}
                            />
                            <Button
                              type="button"
                              text="No"
                              className="btn-danger btn-sm"
                              onClick={() => setOpen(false)}
                            />
                          </div>
                        </div>

                        {error ? (
                          <Alert label={error} className="alert-danger my-2" />
                        ) : null}
                      </div>
                      {footerContent && (
                        <div className="flex justify-end space-x-3 border-t border-slate-100 px-4 py-3 dark:border-slate-700">
                          {footerContent}
                        </div>
                      )}
                    </Dialog.Panel>
                  </Transition.Child>
                </div>
              </div>
            </Dialog>
          </Transition>
        </>
      )}
    </>
  );
};

export default DeleteUserActivity;
