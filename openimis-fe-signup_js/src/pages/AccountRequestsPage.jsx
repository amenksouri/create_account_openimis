import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  Typography,
} from "@mui/material";
import { Helmet, useTranslations, useModulesManager } from "@openimis/fe-core";
import {
  approveAccountRequest,
  fetchAccountRequests,
  rejectAccountRequest,
} from "../api";
import { STATUS_APPROVED, STATUS_PENDING, STATUS_REJECTED } from "../constants";
import ApproveDialog from "../components/ApproveDialog";
import RejectDialog from "../components/RejectDialog";

const TABS = [STATUS_PENDING, STATUS_APPROVED, STATUS_REJECTED];

const STATUS_COLOR = {
  [STATUS_PENDING]: "warning",
  [STATUS_APPROVED]: "success",
  [STATUS_REJECTED]: "default",
};

const AccountRequestsPage = () => {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations("signup", modulesManager);

  const [tab, setTab] = useState(0);
  const [requests, setRequests] = useState([]);
  // null tant que le backend n'a pas repondu : evite d'afficher "non autorise"
  // pendant le chargement.
  const [isValidator, setIsValidator] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [approving, setApproving] = useState(null);
  const [rejecting, setRejecting] = useState(null);

  const load = useCallback(async (status) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAccountRequests(status);
      setIsValidator(!!data.isAccountRequestValidator);
      setRequests(data.accountRequests ?? []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(TABS[tab]);
  }, [tab, load]);

  const handleApprove = async (id, roles) => {
    const response = await approveAccountRequest(id, roles);
    if (response?.success) load(TABS[tab]);
    return response;
  };

  const handleReject = async (id, reason) => {
    const response = await rejectAccountRequest(id, reason);
    if (response?.success) load(TABS[tab]);
    return response;
  };

  return (
    <Box sx={{ p: 3 }}>
      <Helmet title={formatMessage("requests.page.title")} />
      <Typography variant="h6" gutterBottom>
        {formatMessage("requests.page.title")}
      </Typography>

      {isValidator === false && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {formatMessage("requests.notValidator")}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper>
        <Tabs value={tab} onChange={(event, value) => setTab(value)}>
          <Tab label={formatMessage("requests.tab.pending")} />
          <Tab label={formatMessage("requests.tab.approved")} />
          <Tab label={formatMessage("requests.tab.rejected")} />
        </Tabs>

        {loading ? (
          <Box sx={{ p: 4, textAlign: "center" }}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{formatMessage("requests.field.username")}</TableCell>
                  <TableCell>{formatMessage("requests.field.name")}</TableCell>
                  <TableCell>{formatMessage("requests.field.email")}</TableCell>
                  <TableCell>{formatMessage("requests.field.motivation")}</TableCell>
                  <TableCell>{formatMessage("requests.field.status")}</TableCell>
                  <TableCell align="right">{formatMessage("requests.field.actions")}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {requests.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} sx={{ textAlign: "center", py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        {formatMessage("requests.empty")}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
                {requests.map((request) => (
                  <TableRow key={request.id} hover>
                    <TableCell>{request.username}</TableCell>
                    <TableCell>
                      {request.otherNames} {request.lastName}
                    </TableCell>
                    <TableCell>{request.email}</TableCell>
                    <TableCell sx={{ maxWidth: 260 }}>{request.motivation}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={request.status}
                        color={STATUS_COLOR[request.status] ?? "default"}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {request.status === STATUS_PENDING && isValidator && (
                        <>
                          <Button size="small" onClick={() => setApproving(request)}>
                            {formatMessage("requests.approve.action")}
                          </Button>
                          <Button size="small" color="error" onClick={() => setRejecting(request)}>
                            {formatMessage("requests.reject.action")}
                          </Button>
                        </>
                      )}
                      {request.status === STATUS_REJECTED && request.rejectionReason && (
                        <Typography variant="caption" color="text.secondary">
                          {request.rejectionReason}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {approving && (
        <ApproveDialog
          request={approving}
          onApprove={handleApprove}
          onClose={() => setApproving(null)}
        />
      )}
      {rejecting && (
        <RejectDialog
          request={rejecting}
          onReject={handleReject}
          onClose={() => setRejecting(null)}
        />
      )}
    </Box>
  );
};

export default AccountRequestsPage;
