// General imports
import React, { useState, useMemo, useEffect } from "react";
import GlobalFilter from "../table/react-tables/GlobalFilter";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import {
  useTable,
  useRowSelect,
  useSortBy,
  useGlobalFilter,
  usePagination,
} from "react-table";
import { toast } from "react-toastify";
import UpdatePermissionStatus from "@/components/encaps/permissions/UpdatePermissionStatus";
import EffectModal from "@/components/ui/EffectModal";
import PermissionDetails from "@/components/encaps/permissions/PermissionDetails";
import DeletePermissionDialog from "@/components/encaps/permissions/DeletePermissionDialog";
import UpdatePermissionModal from "@/components/encaps/permissions/UpdatePermissionModal";
import PermissionService from "@/services/PermissionService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const IndeterminateCheckbox = React.forwardRef(
  ({ indeterminate, ...rest }, ref) => {
    const defaultRef = React.useRef();
    const resolvedRef = ref || defaultRef;

    React.useEffect(() => {
      resolvedRef.current.indeterminate = indeterminate;
    }, [resolvedRef, indeterminate]);

    return (
      <>
        <input
          type="checkbox"
          ref={resolvedRef}
          {...rest}
          className="table-checkbox"
        />
      </>
    );
  },
);

const PermissionsIndex = () => {
  const COLUMNS = [
    {
      Header: "ID",
      accessor: "id",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Name",
      accessor: "name",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Description",
      accessor: "description",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    // {
    //   Header: 'Status',
    //   accessor: 'status',
    //   Cell: row => {
    //     // One employee details
    //     const [details, setDetails] = useState(null);

    //     // Get details
    //     async function getOne(id) {
    //       try {
    //       } catch (err) {
    //         console.log(err);
    //       }
    //     }

    //     return (

    //       <UpdatePermissionStatus
    //         onOpen={() => getOne(row?.cell?.value?.id)}
    //         label={row?.cell?.value?.status}
    //         details={details}
    //         onSuccess={getAll}
    //       />

    //     );
    //   }
    // },
    {
      Header: "action",
      accessor: "action",
      Cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id, name, description } = row.cell.value;

        async function getOne(id) {
          try {
            setDetails(null);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details

        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <EffectModal
              title="Permission Details"
              label="Details"
              labelClass="btn-success"
              onOpen={() => getOne(id)}
            >
              <PermissionDetails
                details={{
                  id,
                  name,
                  description,
                }}
              />
            </EffectModal>
            <UpdatePermissionModal
              onOpen={() => getOne(id)}
              details={{
                id,
                name,
                description,
              }}
              onSuccess={getAll}
            />

            <DeletePermissionDialog id={id} onSuccess={getAll} name={""} />
          </div>
        );
      },
    },
  ];

  const columns = useMemo(() => COLUMNS, []);

  const [permissions, setPermissions] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  async function getAll() {
    setGetLoading(true);
    try {
      const list = await new PermissionService().getAll();
      setPermissions(list);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  async function handleCreate(e) {
    e.preventDefault();

    setSuccess("");
    setError("");
    setLoading(true);

    try {
      const payload = new FormData();
      payload.append("name", name);
      payload.append("description", description);

      await new PermissionService().create(payload);

      await getAll();

      setShowCreateModal(false);

      // Reset
      setName("");
      setDescription("");

      const msg = "Permission added";
      setSuccess(msg);
      toast.success(msg);
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
    }
    setLoading(false);
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
  }, []);

  // Expensive calculation, runs only when employees state changes
  const data = useMemo(
    () =>
      permissions?.map((item) => ({
        id: item?.permissionId,
        name: item?.permissionName,
        description: "Description not implemented yet",
        action: {
          id: item?.permissionId,
          name: item?.permissionName,
          description: "Description not implemented yet",
        },
      })),
    [permissions],
  );

  // Table instance for data table
  const tableInstance = useTable(
    {
      columns,
      data,
      initialState: { pageSize: 50 },
    },

    useGlobalFilter,
    useSortBy,
    usePagination,
    useRowSelect,

    (hooks) => {
      hooks.visibleColumns.push((columns) => [
        {
          id: "selection",
          Header: ({ getToggleAllRowsSelectedProps }) => (
            <div>
              <IndeterminateCheckbox {...getToggleAllRowsSelectedProps()} />
            </div>
          ),
          Cell: ({ row }) => (
            <div>
              <IndeterminateCheckbox {...row.getToggleRowSelectedProps()} />
            </div>
          ),
        },
        ...columns,
      ]);
    },
  );

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    footerGroups,
    page,
    nextPage,
    previousPage,
    canNextPage,
    canPreviousPage,
    pageOptions,
    state,
    gotoPage,
    pageCount,
    setPageSize,
    setGlobalFilter,
    prepareRow,
  } = tableInstance;

  const { globalFilter, pageIndex, pageSize } = state;

  return (
    <div>
      <h4>Permission</h4>

      <div className="my-2 flex justify-end">
        <Modal
          title="Add Permission"
          label="Add"
          className="max-w-xl"
          themeClass="bg-primary-500"
          activeModal={showCreateModal}
          setActiveModal={() => setShowCreateModal(true)}
          onClose={() => setShowCreateModal(false)}
        >
          <form
            className="text-base text-slate-600 dark:text-slate-300"
            onSubmit={handleCreate}
          >
            <Textinput
              label="Permission Name"
              placeholder="Permission Name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Textarea
              label="Description"
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            {success ? (
              <Alert label={success} className="alert-success my-2" />
            ) : null}
            {error ? (
              <Alert label={error} className="alert-danger my-2" />
            ) : null}

            <div className="flex justify-end">
              <Button
                className="btn-primary my-2"
                type="submit"
                isLoading={loading}
              >
                Create
              </Button>
            </div>
          </form>
        </Modal>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <div className="mb-6 items-center justify-between md:flex">
            <h4 className="card-title">Manage Permission</h4>
            <div>
              <GlobalFilter filter={globalFilter} setFilter={setGlobalFilter} />
            </div>
          </div>
          <div className="-mx-6 overflow-x-auto">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden">
                <table
                  className="min-w-full table-fixed divide-y divide-slate-100 dark:divide-slate-700"
                  {...getTableProps}
                >
                  <thead className="bg-slate-200 dark:bg-slate-700">
                    {headerGroups.map((headerGroup) => (
                      <tr {...headerGroup.getHeaderGroupProps()}>
                        {headerGroup.headers.map((column) => (
                          <th
                            {...column.getHeaderProps(
                              column.getSortByToggleProps(),
                            )}
                            scope="col"
                            className="table-th"
                          >
                            {column.render("Header")}
                            <span>
                              {column.isSorted
                                ? column.isSortedDesc
                                  ? " 🔽"
                                  : " 🔼"
                                : ""}
                            </span>
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody
                    className="divide-y divide-slate-100 bg-white dark:divide-slate-700 dark:bg-slate-800"
                    {...getTableBodyProps}
                  >
                    {page.map((row) => {
                      prepareRow(row);
                      return (
                        <tr {...row.getRowProps()}>
                          {row.cells.map((cell) => {
                            return (
                              <td {...cell.getCellProps()} className="table-td">
                                {cell.render("Cell")}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="mt-6 items-center justify-between space-y-5 md:flex md:space-y-0">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <select
                className="form-control w-max py-2"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
              >
                {[50, 100, 150].map((pageSize) => (
                  <option key={pageSize} value={pageSize}>
                    Show {pageSize}
                  </option>
                ))}
              </select>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Page{" "}
                <span>
                  {pageIndex + 1} of {pageOptions.length}
                </span>
              </span>
            </div>
            <ul className="flex items-center space-x-3 rtl:space-x-reverse">
              <li className="text-xl leading-4 text-slate-900 dark:text-white rtl:rotate-180">
                <button
                  className={` ${
                    !canPreviousPage ? "cursor-not-allowed opacity-50" : ""
                  }`}
                  onClick={() => gotoPage(0)}
                  disabled={!canPreviousPage}
                >
                  <Icon icon="heroicons:chevron-double-left-solid" />
                </button>
              </li>
              <li className="text-sm leading-4 text-slate-900 dark:text-white rtl:rotate-180">
                <button
                  className={` ${
                    !canPreviousPage ? "cursor-not-allowed opacity-50" : ""
                  }`}
                  onClick={() => previousPage()}
                  disabled={!canPreviousPage}
                >
                  Prev
                </button>
              </li>
              {pageOptions.map((page, pageIdx) => (
                <li key={pageIdx}>
                  <button
                    href="#"
                    aria-current="page"
                    className={` ${
                      pageIdx === pageIndex
                        ? "bg-slate-900 font-medium text-white dark:bg-slate-600 dark:text-slate-200"
                        : "bg-slate-100 font-normal text-slate-900 dark:bg-slate-700 dark:text-slate-400"
                    } flex h-6 w-6 items-center justify-center rounded text-sm leading-[16px] transition-all duration-150`}
                    onClick={() => gotoPage(pageIdx)}
                  >
                    {page + 1}
                  </button>
                </li>
              ))}
              <li className="text-sm leading-4 text-slate-900 dark:text-white rtl:rotate-180">
                <button
                  className={` ${
                    !canNextPage ? "cursor-not-allowed opacity-50" : ""
                  }`}
                  onClick={() => nextPage()}
                  disabled={!canNextPage}
                >
                  Next
                </button>
              </li>
              <li className="text-xl leading-4 text-slate-900 dark:text-white rtl:rotate-180">
                <button
                  onClick={() => gotoPage(pageCount - 1)}
                  disabled={!canNextPage}
                  className={` ${
                    !canNextPage ? "cursor-not-allowed opacity-50" : ""
                  }`}
                >
                  <Icon icon="heroicons:chevron-double-right-solid" />
                </button>
              </li>
            </ul>
          </div>
        </Card>
      )}
    </div>
  );
};

export default PermissionsIndex;
