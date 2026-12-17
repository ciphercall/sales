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
import EffectModal from "@/components/ui/EffectModal";
import RoleDetails from "@/components/encaps/roles/RoleDetails";
import UpdateRole from "@/components/encaps/roles/UpdateRole";
import DeleteRoleDialog from "@/components/encaps/roles/DeleteRoleDialog";
import UpdateRoleStatus from "@/components/encaps/roles/UpdateRoleStatus";
import RoleService from "@/services/RoleService";
import PermissionService from "@/services/PermissionService";
import PermissionHeaderCheckbox from "@/components/encaps/roles/PermissionHeaderCheckbox";
import Checkbox from "@/components/ui/Checkbox";
import { Link } from "react-router-dom";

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

const Roles = () => {
  const COLUMNS = [
    {
      Header: "ID",
      accessor: "id",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Role Name",
      accessor: "roleName",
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
    //     const [details, setDetails] = useState(null);

    //     // Get details
    //     async function getOne(id) {
    //       try {
    //         setDetails(null);
    //       } catch (err) {
    //         console.log(err);
    //       }
    //     }

    //     return (
    //       <UpdateRoleStatus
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
      accessor: "action", // Action is id
      Cell: (row) => {
        const [details, setDetails] = useState(null);

        const id = row.cell.value;

        async function getOne(id) {
          try {
            const data = await new RoleService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Link to={`/roles/${id}`}>
              <Tooltip
                content="View"
                placement="top"
                arrow
                animation="shift-away"
                theme="success"
              >
                <button type="button" className={`action-btn bg-success-600`}>
                  <Icon icon="heroicons:eye" />
                </button>
              </Tooltip>
            </Link>
            <Link to={`/update-role/${id}`}>
              <Tooltip
                content="Update"
                placement="top"
                arrow
                animation="shift-away"
                theme="warning"
              >
                <button type="button" className={`action-btn bg-warning-600`}>
                  <Icon icon="heroicons:pencil-square" />
                </button>
              </Tooltip>
            </Link>
            <DeleteRoleDialog id={id} onSuccess={getAll} name={""} />
          </div>
        );
      },
    },
  ];

  const columns = useMemo(() => COLUMNS, []);

  const [roles, setRoles] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [permissions, setPermissions] = useState([]);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [permissionMap, setPermissionMap] = useState(null);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  async function getAll() {
    setGetLoading(true);
    try {
      const list = await new RoleService().getAll();

      setRoles(list);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  async function getSupplements() {
    try {
      const svc = new PermissionService();
      const list = await svc.getAll();
      const map = svc.groupByKey(list);
      setPermissionMap(map);
    } catch (err) {
      console.log(err);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setLoading(true);
    setSuccess("");
    setError("");
    try {
      const payload = {
        roleName: name,
        permission: [...permissions],
      };

      // return console.log(payload);

      await new RoleService().create(payload);

      setShowCreateModal(false);

      await getAll();

      const msg = "Role created successfully!";
      setSuccess(msg);
      toast.success(msg);

      // Reset states
      setName("");
      setPermissions([]);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  const data = useMemo(
    () =>
      roles?.map((role) => ({
        id: role?.roleId,
        roleName: role?.roleName,
        description: "Description not implemented yet",
        action: role?.roleId,
      })),
    [roles],
  );

  // Form input handlers
  function isHeaderChecked(e, actions = []) {
    if (actions.length === 0) return false;

    let isChecked = true;

    actions.forEach((action) => {
      const isActionChecked = permissions.some(
        (item) => item === parseInt(action?.value),
      );
      if (!isActionChecked) {
        isChecked = false;
      }
    });

    return isChecked;
  }

  function toggleHeaderSelect(e, actions = []) {
    const isChecked = isHeaderChecked(null, actions);

    const actionNums = actions?.map((action) => parseInt(action?.value));

    if (!isChecked) {
      setPermissions([...permissions, ...actionNums]);
    } else {
      let tempPermissions = [...permissions];
      actionNums.forEach(
        (num) =>
          (tempPermissions = tempPermissions.filter(
            (permId) => num !== permId,
          )),
      );

      setPermissions(tempPermissions);
    }
  }

  function selectActionToggle(e, action) {
    const isChecked = permissions.some(
      (permId) => permId === parseInt(action?.value),
    );

    if (!isChecked) {
      setPermissions([...permissions, parseInt(action?.value)]);
    } else {
      const temp = permissions?.filter(
        (permId) => permId !== parseInt(action?.value),
      );
      setPermissions(temp);
    }
  }

  // Table instance for data table
  const tableInstance = useTable(
    {
      columns,
      data,
      initialState: { pageSize: 5 },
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
      <h4>Role</h4>

      <div className="my-2 flex justify-end">
        <Link to="/create-role">
          <Button
            text={"add"}
            icon={"heroicons:plus"}
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <div className="mb-6 items-center justify-between md:flex">
            <h4 className="card-title">Manage Role</h4>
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
                {[25, 50, 100].map((pageSize) => (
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

export default Roles;
