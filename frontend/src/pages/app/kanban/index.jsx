import React from "react";
import Button from "@/components/ui/Button";
import Tooltip from "@/components/ui/Tooltip";
import Icon from "@/components/ui/Icon";

import { useSelector, useDispatch } from "react-redux";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import {
  sort,
  toggleColumnModal,
  deleteColumnBoard,
  toggleTaskModal,
} from "./store";
import Task from "./Task";
import AddColumn from "./AddColumn";
import AddTaskModal from "./AddTaskModal";
import { ToastContainer } from "react-toastify";
import EditTaskModal from "./EditTask";
const KanbanPage = () => {
  const { columns, taskModal } = useSelector((state) => state.kanban);
  const dispatch = useDispatch();

  const onDragEnd = (result) => {
    const { destination, source, draggableId, type } = result;

    if (!destination) {
      return;
    }

    dispatch(sort(result));
  };
  return (
    <div>
      <ToastContainer />
      <div className="mb-4 flex flex-wrap items-center justify-between">
        <h4 className="inline-block text-xl font-medium capitalize text-slate-900 lg:text-2xl ltr:pr-4 rtl:pl-4">
          kanban
        </h4>
        <div className="flex items-center justify-end space-x-4 rtl:space-x-reverse">
          <Button
            icon="heroicons-outline:plus"
            text="Add Board"
            className="h-min bg-slate-800 text-sm font-medium text-slate-50 ring-slate-900 hover:ring-2 hover:ring-opacity-80 hover:ring-offset-1 dark:hover:bg-opacity-70 dark:hover:ring-0 dark:hover:ring-offset-0"
            iconclassName=" text-lg"
            onClick={() => dispatch(toggleColumnModal(true))}
          />
        </div>
      </div>

      <div>
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="all-lists" direction="horizontal" type="list">
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="flex space-x-6 overflow-hidden overflow-x-auto pb-4 rtl:space-x-reverse"
              >
                {columns?.map((column, i) => {
                  return (
                    <Draggable
                      key={column.id}
                      draggableId={column.id}
                      index={i}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                        >
                          <div
                            className={`h-full w-[320px] flex-none rounded transition-all duration-100 ${
                              snapshot.isDragging
                                ? "bg-primary-300 shadow-xl"
                                : "bg-slate-200 shadow-none dark:bg-slate-700"
                            } `}
                          >
                            {/* Board Header*/}
                            <div className="relative flex items-center justify-between rounded bg-white px-6 py-5 shadow-base dark:bg-slate-800">
                              <div
                                className="absolute left-0 top-1/2 h-8 w-[2px] -translate-y-1/2"
                                style={{
                                  backgroundColor: column.color,
                                }}
                              ></div>
                              <div className="text-lg font-medium capitalize text-slate-900 dark:text-white">
                                {column.name}
                              </div>
                              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                                <Tooltip
                                  placement="top"
                                  arrow
                                  theme="danger"
                                  content="Delete"
                                >
                                  <button
                                    className="flex h-6 w-6 flex-col items-center justify-center rounded border border-slate-200 text-base text-slate-600 dark:border-slate-700 dark:text-slate-400"
                                    onClick={() =>
                                      dispatch(deleteColumnBoard(column.id))
                                    }
                                  >
                                    <Icon icon="heroicons-outline:trash" />
                                  </button>
                                </Tooltip>

                                <Tooltip
                                  placement="top"
                                  arrow
                                  theme="dark"
                                  content="Add Card"
                                >
                                  <button
                                    className="flex h-6 w-6 flex-col items-center justify-center rounded border border-slate-200 text-base text-slate-600 dark:border-slate-700 dark:text-slate-400"
                                    onClick={() =>
                                      dispatch(
                                        toggleTaskModal({
                                          open: true,
                                          columnId: column.id,
                                        }),
                                      )
                                    }
                                  >
                                    <Icon icon="heroicons-outline:plus-sm" />
                                  </button>
                                </Tooltip>
                              </div>
                            </div>
                            <Droppable
                              droppableId={column.id}
                              type="task"
                              direction="vertical"
                            >
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.droppableProps}
                                  className={`h-full space-y-4 px-2 py-4 ${
                                    snapshot.isDraggingOver && "bg-primary-400"
                                  }`}
                                >
                                  {column.tasks?.map((task, j) => (
                                    <Draggable
                                      key={j}
                                      draggableId={task.id}
                                      index={j}
                                    >
                                      {(provided) => (
                                        <div
                                          ref={provided.innerRef}
                                          {...provided.draggableProps}
                                          {...provided.dragHandleProps}
                                        >
                                          <Task task={task} />
                                        </div>
                                      )}
                                    </Draggable>
                                  ))}
                                  {provided.placeholder}
                                </div>
                              )}
                            </Droppable>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>
      <AddColumn />
      <AddTaskModal />
      <EditTaskModal />
    </div>
  );
};

export default KanbanPage;
