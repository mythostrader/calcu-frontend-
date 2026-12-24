
const DEFAULT_RECENT_LEADS = [
	{
		id: "lead-real-1",
		name: "dasdsasds",
		phone: "23123123224",
		place: "",
		source: "Google",
		status: "New",
		startDate: "2026-09-17",
		followUpDate: "2026-09-20",
		rating: 3,
		score: 50,
		actions: ["first_call"],
		followUpStage: 1,
		notes: "bbjnbmnbmbyjb",
		history: [
			{
				id: "h1",
				type: "call",
				date: "2026-09-22",
				title: "Phone Call (Answered)",
				text: "bbjnbmnbmbyjb"
			},
			{
				id: "h2",
				type: "created",
				date: "2026-09-17",
				title: "Lead created in CRM",
				text: "New lead added to CRM pipeline"
			}
		]
	},
	{
		id: "lead-real-2",
		name: "fidha fidhu",
		phone: "9020600020",
		place: "",
		source: "Google",
		status: "New",
		startDate: "2026-09-22",
		followUpDate: "2026-09-23",
		rating: 3,
		score: 50,
		actions: [],
		followUpStage: 0,
		notes: "",
		history: [
			{
				id: "h3",
				type: "created",
				date: "2026-09-22",
				title: "Lead created in CRM",
				text: "New lead added to CRM pipeline"
			}
		]
	}
];
import React, { useState, useEffect, useRef, useMemo } from "react";
import AgendaCalendar from "./AgendaCalendar.jsx";
import CrmTeamPerformance from "./CrmTeamPerformance.jsx";
import * as import_react from "react";
import * as import_jsx_runtime from "react/jsx-runtime";
import * as import_lucide_react from "lucide-react";
import { playNotificationChime } from "../lib/greetingUtils";
import {
	Plus, X, Search, Phone, Edit2, Trash2,
	Users, UserPlus, Target, CheckCircle2,
	LayoutDashboard, Users as UsersIcon, Settings, BarChart3,
	Mail, MapPin, Star, MessageSquare, FileText, Activity,
	Calendar, ArrowLeft, PhoneCall, TrendingUp,
	Globe, Share2, Menu, AlertTriangle, Eye, CheckSquare, MessageCircle, Filter,
	Archive, RotateCcw,
	Server, Cpu, HardDrive, Wifi, Shield, Lock, Clock, History, ArrowRight, Check, Play, RefreshCw, AlertCircle,
	Mic, Volume2, ExternalLink, Download,
	Briefcase, Building, Zap, DollarSign, Command, Sparkles
} from "lucide-react";
import { SmartOverdueMonitor } from "../components/SmartOverdueMonitor";
import { runSmartOverdueScheduler } from "../lib/smartOverdueEngine";

//#region src/components/DealsHub.jsx
// var import_lucide_react
// var import_jsx_runtime
var DEAL_STAGES = [
	{
		id: "qualification",
		label: "Qualification",
		color: "#3b82f6",
		bg: "rgba(59, 130, 246, 0.15)",
		border: "rgba(59, 130, 246, 0.3)"
	},
	{
		id: "needs_analysis",
		label: "Needs Analysis",
		color: "#6366f1",
		bg: "rgba(99, 102, 241, 0.15)",
		border: "rgba(99, 102, 241, 0.3)"
	},
	{
		id: "proposal",
		label: "Proposal Sent",
		color: "#a855f7",
		bg: "rgba(168, 85, 247, 0.15)",
		border: "rgba(168, 85, 247, 0.3)"
	},
	{
		id: "negotiation",
		label: "Negotiation",
		color: "#f59e0b",
		bg: "rgba(245, 158, 11, 0.15)",
		border: "rgba(245, 158, 11, 0.3)"
	},
	{
		id: "won",
		label: "Closed Won",
		color: "#10b981",
		bg: "rgba(16, 185, 129, 0.15)",
		border: "rgba(16, 185, 129, 0.3)"
	},
	{
		id: "lost",
		label: "Closed Lost",
		color: "#ef4444",
		bg: "rgba(239, 68, 68, 0.15)",
		border: "rgba(239, 68, 68, 0.3)"
	}
];
function DealsHub({ deals = [], onSaveDeal, onDeleteDeal, onMoveStage, onCreateQuoteFromDeal, isModalOpen, setIsModalOpen }) {
	const [viewMode, setViewMode] = (0, import_react.useState)("kanban");
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [filterPriority, setFilterPriority] = (0, import_react.useState)("all");
	const [editingDeal, setEditingDeal] = (0, import_react.useState)(null);
	const [formData, setFormData] = (0, import_react.useState)({
		title: "",
		company: "",
		contactName: "",
		contactPhone: "",
		contactEmail: "",
		value: "",
		stage: "qualification",
		probability: 50,
		expectedClose: "",
		priority: "medium",
		notes: ""
	});
	const openNewDealModal = () => {
		setEditingDeal(null);
		setFormData({
			title: "",
			company: "",
			contactName: "",
			contactPhone: "",
			contactEmail: "",
			value: "",
			stage: "qualification",
			probability: 50,
			expectedClose: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10),
			priority: "medium",
			notes: ""
		});
		setIsModalOpen(true);
	};
	const openEditModal = (deal) => {
		setEditingDeal(deal);
		setFormData({
			title: deal.title || "",
			company: deal.company || "",
			contactName: deal.contactName || "",
			contactPhone: deal.contactPhone || "",
			contactEmail: deal.contactEmail || "",
			value: deal.value || "",
			stage: deal.stage || "qualification",
			probability: deal.probability !== void 0 ? deal.probability : 50,
			expectedClose: deal.expectedClose || "",
			priority: deal.priority || "medium",
			notes: deal.notes || ""
		});
		setIsModalOpen(true);
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		if (!formData.title || !formData.company) {
			alert("Please provide at least a Deal Title and Company Name");
			return;
		}
		onSaveDeal({
			id: editingDeal ? editingDeal.id : `deal-${Date.now()}`,
			title: formData.title,
			company: formData.company,
			contactName: formData.contactName,
			contactPhone: formData.contactPhone,
			contactEmail: formData.contactEmail,
			value: parseFloat(formData.value) || 0,
			stage: formData.stage,
			probability: parseInt(formData.probability) || 50,
			expectedClose: formData.expectedClose,
			priority: formData.priority,
			notes: formData.notes,
			createdAt: editingDeal ? editingDeal.createdAt : (/* @__PURE__ */ new Date()).toISOString()
		});
		setIsModalOpen(false);
	};
	const filteredDeals = (0, import_react.useMemo)(() => {
		return deals.filter((deal) => {
			const matchesSearch = (deal.title || "").toLowerCase().includes(searchQuery.toLowerCase()) || (deal.company || "").toLowerCase().includes(searchQuery.toLowerCase()) || (deal.contactName || "").toLowerCase().includes(searchQuery.toLowerCase());
			const matchesPriority = filterPriority === "all" || deal.priority === filterPriority;
			return matchesSearch && matchesPriority;
		});
	}, [
		deals,
		searchQuery,
		filterPriority
	]);
	const metrics = (0, import_react.useMemo)(() => {
		const totalPipeline = deals.filter((d) => d.stage !== "lost").reduce((sum, d) => sum + (Number(d.value) || 0), 0);
		const weightedPipeline = deals.filter((d) => d.stage !== "lost").reduce((sum, d) => sum + (Number(d.value) || 0) * (Number(d.probability) || 0) / 100, 0);
		const wonValue = deals.filter((d) => d.stage === "won").reduce((sum, d) => sum + (Number(d.value) || 0), 0);
		const activeCount = deals.filter((d) => d.stage !== "won" && d.stage !== "lost").length;
		const wonCount = deals.filter((d) => d.stage === "won").length;
		const closedCount = deals.filter((d) => d.stage === "won" || d.stage === "lost").length;
		return {
			totalPipeline,
			weightedPipeline,
			wonValue,
			activeCount,
			winRate: closedCount > 0 ? Math.round(wonCount / closedCount * 100) : 100,
			avgDealSize: deals.length > 0 ? Math.round(totalPipeline / (deals.length || 1)) : 0
		};
	}, [deals]);
	const formatCurrency = (val) => {
		return new Intl.NumberFormat("en-IN", {
			style: "currency",
			currency: "INR",
			maximumFractionDigits: 0
		}).format(val || 0);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "crm-hub deals-hub",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "stats-grid",
			style: { marginBottom: "1.75rem" },
			children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Total Active Pipeline"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(59, 130, 246, 0.15)",
							color: "#60a5fa"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.DollarSign, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: formatCurrency(metrics.totalPipeline)
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-footer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "stat-trend positive",
						children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.TrendingUp, { size: 14 }),
							" ",
							metrics.activeCount,
							" Open Deals"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "var(--text-muted)",
							fontSize: "0.8rem"
						},
						children: "In Sales Funnel"
					})]
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Weighted Forecast"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(168, 85, 247, 0.15)",
							color: "#c084fc"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.TrendingUp, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: formatCurrency(metrics.weightedPipeline)
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "#a78bfa",
							fontSize: "0.85rem",
							fontWeight: "500"
						},
						children: "Probability Adjusted"
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Closed Won Revenue"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(16, 185, 129, 0.15)",
							color: "#34d399"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					style: { color: "#34d399" },
					children: formatCurrency(metrics.wonValue)
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "stat-trend positive",
						children: [
							"Win Rate: ",
							metrics.winRate,
							"%"
						]
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Average Deal Size"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(245, 158, 11, 0.15)",
							color: "#fbbf24"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Tag, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: formatCurrency(metrics.avgDealSize)
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "var(--text-muted)",
							fontSize: "0.8rem"
						},
						children: "Per Opportunity"
					})
				})
				]
			})
			]
		}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "action-bar",
			style: {
				display: "flex",
				gap: "1rem",
				flexWrap: "wrap",
				alignItems: "center",
				justifyContent: "space-between",
				marginBottom: "1.5rem"
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					gap: "0.75rem",
					flex: 1,
					minWidth: "300px"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "search-box",
					style: {
						flex: 1,
						position: "relative"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Search, {
						size: 18,
						style: {
							position: "absolute",
							left: "1rem",
							top: "50%",
							transform: "translateY(-50%)",
							color: "var(--text-muted)"
						}
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						placeholder: "Search deals by title, company, or contact...",
						value: searchQuery,
						onChange: (e) => setSearchQuery(e.target.value),
						className: "search-input",
						style: {
							width: "100%",
							paddingLeft: "2.75rem",
							height: "44px",
							background: "rgba(15, 23, 42, 0.6)",
							border: "1px solid var(--border)",
							borderRadius: "12px",
							color: "#fff"
						}
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: filterPriority,
					onChange: (e) => setFilterPriority(e.target.value),
					className: "filter-select",
					style: {
						padding: "0 1rem",
						height: "44px",
						background: "rgba(15, 23, 42, 0.6)",
						border: "1px solid var(--border)",
						borderRadius: "12px",
						color: "#fff",
						cursor: "pointer"
					},
					children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "all",
						children: "All Priorities"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "high",
						children: "High Priority"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "medium",
						children: "Medium Priority"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "low",
						children: "Low Priority"
					})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					gap: "0.75rem",
					alignItems: "center"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						background: "rgba(15, 23, 42, 0.8)",
						padding: "4px",
						borderRadius: "10px",
						border: "1px solid var(--border)"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setViewMode("kanban"),
						style: {
							background: viewMode === "kanban" ? "var(--primary)" : "transparent",
							color: viewMode === "kanban" ? "#fff" : "var(--text-muted)",
							border: "none",
							padding: "6px 12px",
							borderRadius: "8px",
							cursor: "pointer",
							display: "flex",
							alignItems: "center",
							gap: "6px",
							fontSize: "0.85rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.LayoutGrid, { size: 15 }), " Board"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setViewMode("list"),
						style: {
							background: viewMode === "list" ? "var(--primary)" : "transparent",
							color: viewMode === "list" ? "#fff" : "var(--text-muted)",
							border: "none",
							padding: "6px 12px",
							borderRadius: "8px",
							cursor: "pointer",
							display: "flex",
							alignItems: "center",
							gap: "6px",
							fontSize: "0.85rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.List, { size: 15 }), " List"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "btn btn-primary",
					onClick: openNewDealModal,
					style: {
						display: "flex",
						alignItems: "center",
						gap: "0.5rem",
						height: "44px",
						padding: "0 1.25rem",
						borderRadius: "12px",
						fontWeight: 600
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " New Deal"]
				})]
			})]
		}),
			viewMode === "kanban" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "crm-kanban-board",
				style: {
					display: "grid",
					gridTemplateColumns: "repeat(6, minmax(280px, 1fr))",
					gap: "1rem",
					overflowX: "auto",
					paddingBottom: "1.5rem"
				},
				children: DEAL_STAGES.map((stage) => {
					const stageDeals = filteredDeals.filter((d) => d.stage === stage.id);
					const stageTotal = stageDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "kanban-stage-col",
						style: {
							background: "rgba(15, 23, 42, 0.45)",
							backdropFilter: "blur(12px)",
							borderRadius: "16px",
							border: `1px solid ${stage.border}`,
							display: "flex",
							flexDirection: "column",
							maxHeight: "calc(100vh - 280px)",
							minHeight: "400px"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								padding: "1rem",
								borderBottom: "1px solid var(--border)",
								background: stage.bg,
								borderRadius: "16px 16px 0 0"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									alignItems: "center",
									marginBottom: "4px"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: {
										fontWeight: 600,
										color: stage.color,
										fontSize: "0.95rem"
									},
									children: stage.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: {
										background: stage.color,
										color: "#000",
										fontSize: "0.75rem",
										fontWeight: 700,
										padding: "2px 8px",
										borderRadius: "12px"
									},
									children: stageDeals.length
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									fontSize: "0.8rem",
									color: "var(--text-muted)"
								},
								children: ["Total: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									style: { color: "#fff" },
									children: formatCurrency(stageTotal)
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							style: {
								padding: "0.75rem",
								overflowY: "auto",
								flex: 1,
								display: "flex",
								flexDirection: "column",
								gap: "0.75rem"
							},
							children: stageDeals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									textAlign: "center",
									padding: "2rem 1rem",
									color: "var(--text-muted)",
									fontSize: "0.85rem"
								},
								children: "No deals in this stage"
							}) : stageDeals.map((deal) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("div", {
								className: "deal-card",
								style: {
									background: "rgba(30, 41, 59, 0.7)",
									border: "1px solid var(--border)",
									borderRadius: "12px",
									padding: "1rem",
									boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
									transition: "all 0.2s ease",
									cursor: "pointer"
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										justifyContent: "space-between",
										alignItems: "flex-start",
										marginBottom: "0.5rem"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										style: {
											fontSize: "0.7rem",
											textTransform: "uppercase",
											letterSpacing: "0.5px",
											padding: "2px 8px",
											borderRadius: "6px",
											fontWeight: 600,
											background: deal.priority === "high" ? "rgba(239, 68, 68, 0.2)" : deal.priority === "medium" ? "rgba(245, 158, 11, 0.2)" : "rgba(59, 130, 246, 0.2)",
											color: deal.priority === "high" ? "#ef4444" : deal.priority === "medium" ? "#f59e0b" : "#60a5fa"
										},
										children: [deal.priority, " priority"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											display: "flex",
											gap: "4px"
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: (e) => {
												e.stopPropagation();
												openEditModal(deal);
											},
											style: {
												background: "transparent",
												border: "none",
												color: "var(--text-muted)",
												cursor: "pointer",
												padding: "4px"
											},
											title: "Edit Deal",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 13 })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: (e) => {
												e.stopPropagation();
												onDeleteDeal(deal.id);
											},
											style: {
												background: "transparent",
												border: "none",
												color: "#ef4444",
												cursor: "pointer",
												padding: "4px"
											},
											title: "Delete Deal",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 13 })
										})]
									})]
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										fontWeight: 600,
										fontSize: "0.95rem",
										color: "#fff",
										marginBottom: "0.25rem"
									},
									children: deal.title
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										fontSize: "0.82rem",
										color: "var(--text-muted)",
										display: "flex",
										alignItems: "center",
										gap: "5px",
										marginBottom: "0.75rem"
									},
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building, { size: 13 }),
										" ",
										deal.company
									]
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										justifyContent: "space-between",
										alignItems: "center",
										padding: "0.5rem 0",
										borderTop: "1px solid rgba(255,255,255,0.06)",
										borderBottom: "1px solid rgba(255,255,255,0.06)",
										marginBottom: "0.75rem"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											fontSize: "1.05rem",
											fontWeight: 700,
											color: "#34d399"
										},
										children: formatCurrency(deal.value)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										style: {
											fontSize: "0.75rem",
											color: "var(--text-muted)"
										},
										children: [deal.probability, "% win prob"]
									})]
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										justifyContent: "space-between",
										alignItems: "center",
										fontSize: "0.78rem",
										color: "var(--text-muted)"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										style: {
											display: "flex",
											alignItems: "center",
											gap: "4px"
										},
										children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Calendar, { size: 12 }),
											" ",
											deal.expectedClose || "No Date"
										]
									}), onCreateQuoteFromDeal && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: (e) => {
											e.stopPropagation();
											onCreateQuoteFromDeal(deal);
										},
										style: {
											background: "rgba(139, 92, 246, 0.2)",
											border: "1px solid rgba(139, 92, 246, 0.4)",
											color: "#c084fc",
											padding: "3px 8px",
											borderRadius: "6px",
											fontSize: "0.72rem",
											cursor: "pointer",
											display: "flex",
											alignItems: "center",
											gap: "4px"
										},
										title: "Create Quotation from this Deal",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 11 }), " Quote"]
									})]
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										marginTop: "0.75rem",
										display: "flex",
										gap: "4px",
										alignItems: "center"
									},
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: deal.stage,
										onChange: (e) => onMoveStage(deal.id, e.target.value),
										style: {
											flex: 1,
											fontSize: "0.75rem",
											background: "rgba(15, 23, 42, 0.8)",
											border: "1px solid var(--border)",
											color: "#fff",
											borderRadius: "6px",
											padding: "4px 6px",
											cursor: "pointer"
										},
										children: DEAL_STAGES.map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("option", {
											value: s.id,
											children: ["Move to: ", s.label]
										}, s.id))
									})
								})
								]
							}, deal.id))
						})]
					}, stage.id);
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "crm-table-container",
				style: {
					background: "var(--bg-card)",
					borderRadius: "16px",
					border: "1px solid var(--border)",
					overflow: "hidden"
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					style: {
						width: "100%",
						borderCollapse: "collapse",
						textAlign: "left",
						fontSize: "0.9rem"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							style: {
								background: "rgba(15, 23, 42, 0.8)",
								borderBottom: "1px solid var(--border)",
								color: "var(--text-muted)"
							},
							children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								style: { padding: "1rem" },
								children: "Deal Title & Company"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								style: { padding: "1rem" },
								children: "Contact"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								style: { padding: "1rem" },
								children: "Value (INR)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								style: { padding: "1rem" },
								children: "Stage"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								style: { padding: "1rem" },
								children: "Probability"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								style: { padding: "1rem" },
								children: "Expected Close"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								style: { padding: "1rem" },
								children: "Priority"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								style: {
									padding: "1rem",
									textAlign: "right"
								},
								children: "Actions"
							})
							]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						children: filteredDeals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								colSpan: "8",
								style: {
									padding: "3rem",
									textAlign: "center",
									color: "var(--text-muted)"
								},
								children: "No deals match your search criteria."
							})
						}) : filteredDeals.map((deal) => {
							const stageObj = DEAL_STAGES.find((s) => s.id === deal.stage) || DEAL_STAGES[0];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								style: {
									borderBottom: "1px solid rgba(255,255,255,0.04)",
									transition: "background 0.2s"
								},
								children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									style: { padding: "1rem" },
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											fontWeight: 600,
											color: "#fff"
										},
										children: deal.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											fontSize: "0.8rem",
											color: "var(--text-muted)",
											display: "flex",
											alignItems: "center",
											gap: "4px"
										},
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building, { size: 12 }),
											" ",
											deal.company
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									style: { padding: "1rem" },
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: { color: "#e2e8f0" },
										children: deal.contactName || "—"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											fontSize: "0.8rem",
											color: "var(--text-muted)"
										},
										children: deal.contactPhone || deal.contactEmail || ""
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									style: {
										padding: "1rem",
										fontWeight: 700,
										color: "#34d399"
									},
									children: formatCurrency(deal.value)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									style: { padding: "1rem" },
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										style: {
											padding: "4px 10px",
											borderRadius: "8px",
											background: stageObj.bg,
											color: stageObj.color,
											fontWeight: 600,
											fontSize: "0.8rem",
											border: `1px solid ${stageObj.border}`
										},
										children: stageObj.label
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									style: {
										padding: "1rem",
										color: "#e2e8f0"
									},
									children: [deal.probability, "%"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									style: {
										padding: "1rem",
										color: "var(--text-muted)",
										fontSize: "0.85rem"
									},
									children: deal.expectedClose || "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									style: { padding: "1rem" },
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										style: {
											fontSize: "0.75rem",
											textTransform: "capitalize",
											color: deal.priority === "high" ? "#ef4444" : deal.priority === "medium" ? "#f59e0b" : "#60a5fa"
										},
										children: ["● ", deal.priority]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									style: {
										padding: "1rem",
										textAlign: "right"
									},
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											display: "flex",
											gap: "8px",
											justifyContent: "flex-end"
										},
										children: [
											onCreateQuoteFromDeal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => onCreateQuoteFromDeal(deal),
												className: "btn btn-secondary",
												style: {
													padding: "4px 8px",
													fontSize: "0.75rem"
												},
												title: "Create Quotation",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 13 })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => openEditModal(deal),
												className: "btn btn-secondary",
												style: {
													padding: "4px 8px",
													fontSize: "0.75rem"
												},
												title: "Edit",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 13 })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: () => onDeleteDeal(deal.id),
												className: "btn btn-danger",
												style: {
													padding: "4px 8px",
													fontSize: "0.75rem"
												},
												title: "Delete",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 13 })
											})
										]
									})
								})
								]
							}, deal.id);
						})
					})]
				})
			}),
			isModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				style: {
					position: "fixed",
					inset: 0,
					background: "rgba(0,0,0,0.7)",
					backdropFilter: "blur(8px)",
					zIndex: 1e3,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					padding: "1rem"
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-card",
					style: {
						background: "#0b1329",
						border: "1px solid var(--border)",
						borderRadius: "20px",
						width: "100%",
						maxWidth: "600px",
						maxHeight: "90vh",
						overflowY: "auto",
						padding: "2rem",
						boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "1.5rem",
							borderBottom: "1px solid var(--border)",
							paddingBottom: "1rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							style: {
								fontSize: "1.25rem",
								fontWeight: 700,
								color: "#fff"
							},
							children: editingDeal ? "Edit Deal" : "Create New Opportunity Deal"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setIsModalOpen(false),
							style: {
								background: "transparent",
								border: "none",
								color: "var(--text-muted)",
								cursor: "pointer",
								fontSize: "1.25rem"
							},
							children: "✕"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.25rem"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Deal Title *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								placeholder: "e.g. ERP Cloud Rollout 2026",
								value: formData.title,
								onChange: (e) => setFormData({
									...formData,
									title: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								}
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Company Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									placeholder: "e.g. Malabar Tech Solutions",
									value: formData.company,
									onChange: (e) => setFormData({
										...formData,
										company: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Deal Value (INR ₹) *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									required: true,
									min: "0",
									placeholder: "e.g. 150000",
									value: formData.value,
									onChange: (e) => setFormData({
										...formData,
										value: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Contact Person"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "e.g. Rahul Menon",
									value: formData.contactName,
									onChange: (e) => setFormData({
										...formData,
										contactName: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Contact Phone"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "+91...",
									value: formData.contactPhone,
									onChange: (e) => setFormData({
										...formData,
										contactPhone: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Sales Stage"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: formData.stage,
									onChange: (e) => setFormData({
										...formData,
										stage: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									},
									children: DEAL_STAGES.map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
										value: s.id,
										children: s.label
									}, s.id))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Priority"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: formData.priority,
									onChange: (e) => setFormData({
										...formData,
										priority: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "high",
										children: "High Priority"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "medium",
										children: "Medium Priority"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "low",
										children: "Low Priority"
									})
									]
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Expected Close Date"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: formData.expectedClose,
									onChange: (e) => setFormData({
										...formData,
										expectedClose: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: [
										"Win Probability: ",
										formData.probability,
										"%"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: "0",
									max: "100",
									step: "5",
									value: formData.probability,
									onChange: (e) => setFormData({
										...formData,
										probability: e.target.value
									}),
									style: {
										width: "100%",
										marginTop: "0.5rem"
									}
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Notes & Deal Context"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: "3",
								placeholder: "Key decision criteria, objections, or next steps...",
								value: formData.notes,
								onChange: (e) => setFormData({
									...formData,
									notes: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								}
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								marginTop: "1rem",
								borderTop: "1px solid var(--border)",
								paddingTop: "1.25rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setIsModalOpen(false),
								className: "btn btn-secondary",
								style: {
									padding: "0.75rem 1.5rem",
									borderRadius: "10px"
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								style: {
									padding: "0.75rem 1.75rem",
									borderRadius: "10px",
									fontWeight: 600
								},
								children: editingDeal ? "Save Changes" : "Create Deal"
							})]
						})
						]
					})]
				})
			})
		]
	});
}
//#endregion
//#region src/components/ContactsHub.jsx
function ContactsHub({ contacts = [], onSaveContact, onDeleteContact, onCreateDealFromContact, onOpenWhatsApp, isModalOpen, setIsModalOpen }) {
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("all");
	const [editingContact, setEditingContact] = (0, import_react.useState)(null);
	const [formData, setFormData] = (0, import_react.useState)({
		name: "",
		company: "",
		position: "",
		email: "",
		phone: "",
		location: "",
		tags: "",
		status: "Prospect"
	});
	const openNewContactModal = () => {
		setEditingContact(null);
		setFormData({
			name: "",
			company: "",
			position: "",
			email: "",
			phone: "",
			location: "",
			tags: "",
			status: "Prospect"
		});
		setIsModalOpen(true);
	};
	const openEditModal = (contact) => {
		setEditingContact(contact);
		setFormData({
			name: contact.name || "",
			company: contact.company || "",
			position: contact.position || "",
			email: contact.email || "",
			phone: contact.phone || "",
			location: contact.location || "",
			tags: Array.isArray(contact.tags) ? contact.tags.join(", ") : contact.tags || "",
			status: contact.status || "Prospect"
		});
		setIsModalOpen(true);
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		if (!formData.name) {
			alert("Contact Name is required.");
			return;
		}
		const tagsArray = formData.tags ? formData.tags.split(",").map((t) => t.trim()).filter(Boolean) : [];
		onSaveContact({
			id: editingContact ? editingContact.id : `contact-${Date.now()}`,
			name: formData.name,
			company: formData.company,
			position: formData.position,
			email: formData.email,
			phone: formData.phone,
			location: formData.location,
			tags: tagsArray,
			status: formData.status,
			totalDeals: editingContact ? editingContact.totalDeals : 0,
			lifetimeValue: editingContact ? editingContact.lifetimeValue : 0,
			createdAt: editingContact ? editingContact.createdAt : (/* @__PURE__ */ new Date()).toISOString()
		});
		setIsModalOpen(false);
	};
	const filteredContacts = (0, import_react.useMemo)(() => {
		return contacts.filter((contact) => {
			const matchesSearch = (contact.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || (contact.company || "").toLowerCase().includes(searchQuery.toLowerCase()) || (contact.email || "").toLowerCase().includes(searchQuery.toLowerCase()) || (contact.phone || "").includes(searchQuery);
			const matchesStatus = statusFilter === "all" || contact.status === statusFilter;
			return matchesSearch && matchesStatus;
		});
	}, [
		contacts,
		searchQuery,
		statusFilter
	]);
	const stats = (0, import_react.useMemo)(() => {
		return {
			total: contacts.length,
			customers: contacts.filter((c) => c.status === "Customer").length,
			prospects: contacts.filter((c) => c.status === "Prospect").length,
			totalValue: contacts.reduce((sum, c) => sum + (Number(c.lifetimeValue) || 0), 0)
		};
	}, [contacts]);
	const formatCurrency = (val) => {
		return new Intl.NumberFormat("en-IN", {
			style: "currency",
			currency: "INR",
			maximumFractionDigits: 0
		}).format(val || 0);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "crm-hub contacts-hub",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "stats-grid",
			style: { marginBottom: "1.75rem" },
			children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Total Contacts"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(59, 130, 246, 0.15)",
							color: "#60a5fa"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Users, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: stats.total
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "var(--text-muted)",
							fontSize: "0.85rem"
						},
						children: "Direct Client Directory"
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Active Customers"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(16, 185, 129, 0.15)",
							color: "#34d399"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Star, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					style: { color: "#34d399" },
					children: stats.customers
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-trend positive",
						children: "Paying Clients"
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Prospects & Leads"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(245, 158, 11, 0.15)",
							color: "#fbbf24"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Briefcase, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: stats.prospects
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "#fbbf24",
							fontSize: "0.85rem"
						},
						children: "In Nurture Funnel"
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Total Account Value"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(168, 85, 247, 0.15)",
							color: "#c084fc"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowUpRight, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: formatCurrency(stats.totalValue)
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "var(--text-muted)",
							fontSize: "0.85rem"
						},
						children: "Customer Lifetime Value"
					})
				})
				]
			})
			]
		}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "action-bar",
			style: {
				display: "flex",
				gap: "1rem",
				flexWrap: "wrap",
				alignItems: "center",
				justifyContent: "space-between",
				marginBottom: "1.5rem"
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					gap: "0.75rem",
					flex: 1,
					minWidth: "300px"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "search-box",
					style: {
						flex: 1,
						position: "relative"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Search, {
						size: 18,
						style: {
							position: "absolute",
							left: "1rem",
							top: "50%",
							transform: "translateY(-50%)",
							color: "var(--text-muted)"
						}
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						placeholder: "Search by name, company, email, phone...",
						value: searchQuery,
						onChange: (e) => setSearchQuery(e.target.value),
						className: "search-input",
						style: {
							width: "100%",
							paddingLeft: "2.75rem",
							height: "44px",
							background: "rgba(15, 23, 42, 0.6)",
							border: "1px solid var(--border)",
							borderRadius: "12px",
							color: "#fff"
						}
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: statusFilter,
					onChange: (e) => setStatusFilter(e.target.value),
					style: {
						padding: "0 1rem",
						height: "44px",
						background: "rgba(15, 23, 42, 0.6)",
						border: "1px solid var(--border)",
						borderRadius: "12px",
						color: "#fff",
						cursor: "pointer"
					},
					children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "all",
						children: "All Statuses"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "Customer",
						children: "Customer"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "Prospect",
						children: "Prospect"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "Lead",
						children: "Lead"
					})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				className: "btn btn-primary",
				onClick: openNewContactModal,
				style: {
					display: "flex",
					alignItems: "center",
					gap: "0.5rem",
					height: "44px",
					padding: "0 1.25rem",
					borderRadius: "12px",
					fontWeight: 600
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.UserPlus, { size: 18 }), " Add Contact"]
			})]
		}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			style: {
				display: "grid",
				gridTemplateColumns: "repeat(auto-fill, minmax(330px, 1fr))",
				gap: "1.25rem"
			},
			children: filteredContacts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				style: {
					gridColumn: "1 / -1",
					textAlign: "center",
					padding: "3.5rem",
					background: "var(--bg-card)",
					borderRadius: "16px",
					border: "1px solid var(--border)",
					color: "var(--text-muted)"
				},
				children: "No contacts found matching your criteria."
			}) : filteredContacts.map((contact) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("div", {
				className: "contact-card",
				style: {
					background: "rgba(16, 23, 42, 0.7)",
					backdropFilter: "blur(12px)",
					border: "1px solid var(--border)",
					borderRadius: "16px",
					padding: "1.25rem",
					display: "flex",
					flexDirection: "column",
					gap: "0.75rem",
					boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
					position: "relative"
				},
				children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						justifyContent: "space-between",
						alignItems: "flex-start"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							gap: "12px",
							alignItems: "center"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							style: {
								width: "46px",
								height: "46px",
								borderRadius: "14px",
								background: contact.status === "Customer" ? "linear-gradient(135deg, #10b981, #059669)" : "linear-gradient(135deg, #3b82f6, #6366f1)",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								color: "#fff",
								fontWeight: 700,
								fontSize: "1.1rem"
							},
							children: (contact.name || "C").slice(0, 1).toUpperCase()
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								style: {
									fontSize: "1rem",
									fontWeight: 700,
									color: "#fff",
									margin: 0
								},
								children: contact.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								style: {
									fontSize: "0.8rem",
									color: "var(--text-muted)"
								},
								children: contact.position || "Representative"
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							padding: "3px 10px",
							borderRadius: "12px",
							fontSize: "0.72rem",
							fontWeight: 600,
							background: contact.status === "Customer" ? "rgba(16, 185, 129, 0.2)" : "rgba(59, 130, 246, 0.2)",
							color: contact.status === "Customer" ? "#34d399" : "#60a5fa"
						},
						children: contact.status
					})]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						flexDirection: "column",
						gap: "6px",
						fontSize: "0.85rem",
						color: "#cbd5e1",
						marginTop: "0.25rem"
					},
					children: [
						contact.company && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "8px"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building, {
								size: 14,
								style: { color: "var(--text-muted)" }
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: contact.company })]
						}),
						contact.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "8px",
								color: "var(--text-muted)"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { size: 14 }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: contact.location })]
						}),
						contact.email && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "8px"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Mail, {
								size: 14,
								style: { color: "var(--text-muted)" }
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: `mailto:${contact.email}`,
								style: {
									color: "#60a5fa",
									textDecoration: "none"
								},
								children: contact.email
							})]
						}),
						contact.phone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "8px"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Phone, {
								size: 14,
								style: { color: "var(--text-muted)" }
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: contact.phone })]
						})
					]
				}),
					contact.tags && contact.tags.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						style: {
							display: "flex",
							gap: "6px",
							flexWrap: "wrap",
							marginTop: "4px"
						},
						children: contact.tags.map((tag, idx) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("span", {
							style: {
								background: "rgba(255,255,255,0.06)",
								padding: "2px 8px",
								borderRadius: "6px",
								fontSize: "0.72rem",
								color: "#94a3b8"
							},
							children: ["#", tag]
						}, idx))
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							gap: "8px",
							marginTop: "auto",
							paddingTop: "0.75rem",
							borderTop: "1px solid rgba(255,255,255,0.06)"
						},
						children: [
							contact.phone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => {
									if (onOpenWhatsApp) onOpenWhatsApp(contact.phone, contact.name);
									else window.open(`https://wa.me/${contact.phone.replace(/[^0-9]/g, "")}`, "_blank");
								},
								style: {
									flex: 1,
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									gap: "5px",
									padding: "7px 0",
									borderRadius: "8px",
									background: "rgba(34, 197, 94, 0.15)",
									border: "1px solid rgba(34, 197, 94, 0.3)",
									color: "#4ade80",
									cursor: "pointer",
									fontSize: "0.8rem",
									fontWeight: 600
								},
								title: "Send WhatsApp",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 14 }), " WhatsApp"]
							}),
							onCreateDealFromContact && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => onCreateDealFromContact(contact),
								style: {
									display: "flex",
									alignItems: "center",
									gap: "5px",
									padding: "7px 12px",
									borderRadius: "8px",
									background: "rgba(99, 102, 241, 0.15)",
									border: "1px solid rgba(99, 102, 241, 0.3)",
									color: "#818cf8",
									cursor: "pointer",
									fontSize: "0.8rem"
								},
								title: "Convert to Deal",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Briefcase, { size: 14 }), " Deal"]
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => openEditModal(contact),
								style: {
									background: "rgba(255,255,255,0.06)",
									border: "1px solid var(--border)",
									borderRadius: "8px",
									color: "var(--text-muted)",
									cursor: "pointer",
									padding: "7px 10px"
								},
								title: "Edit Contact",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 14 })
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => onDeleteContact(contact.id),
								style: {
									background: "rgba(239, 68, 68, 0.1)",
									border: "1px solid rgba(239, 68, 68, 0.3)",
									borderRadius: "8px",
									color: "#ef4444",
									cursor: "pointer",
									padding: "7px 10px"
								},
								title: "Delete Contact",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 14 })
							})
						]
					})
				]
			}, contact.id))
		}),
			isModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				style: {
					position: "fixed",
					inset: 0,
					background: "rgba(0,0,0,0.7)",
					backdropFilter: "blur(8px)",
					zIndex: 1e3,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					padding: "1rem"
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-card",
					style: {
						background: "#0b1329",
						border: "1px solid var(--border)",
						borderRadius: "20px",
						width: "100%",
						maxWidth: "540px",
						maxHeight: "90vh",
						overflowY: "auto",
						padding: "2rem",
						boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "1.5rem",
							borderBottom: "1px solid var(--border)",
							paddingBottom: "1rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							style: {
								fontSize: "1.25rem",
								fontWeight: 700,
								color: "#fff"
							},
							children: editingContact ? "Edit CRM Contact" : "Add New Contact Profile"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setIsModalOpen(false),
							style: {
								background: "transparent",
								border: "none",
								color: "var(--text-muted)",
								cursor: "pointer",
								fontSize: "1.25rem"
							},
							children: "✕"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.2rem"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Full Name *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								placeholder: "e.g. Rahul Menon",
								value: formData.name,
								onChange: (e) => setFormData({
									...formData,
									name: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								}
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Company"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "e.g. Malabar Tech",
									value: formData.company,
									onChange: (e) => setFormData({
										...formData,
										company: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Job Title / Role"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "e.g. Managing Director",
									value: formData.position,
									onChange: (e) => setFormData({
										...formData,
										position: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Phone / WhatsApp"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "+91...",
									value: formData.phone,
									onChange: (e) => setFormData({
										...formData,
										phone: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Email Address"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "email",
									placeholder: "name@company.com",
									value: formData.email,
									onChange: (e) => setFormData({
										...formData,
										email: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Location / City"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "e.g. Kozhikode, Kerala",
									value: formData.location,
									onChange: (e) => setFormData({
										...formData,
										location: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Account Status"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: formData.status,
									onChange: (e) => setFormData({
										...formData,
										status: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Prospect",
										children: "Prospect"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Customer",
										children: "Active Customer"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Lead",
										children: "Lead"
									})
									]
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Tags (comma separated)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								placeholder: "VIP, Key Account, Logistics, Enterprise",
								value: formData.tags,
								onChange: (e) => setFormData({
									...formData,
									tags: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								}
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								marginTop: "1rem",
								borderTop: "1px solid var(--border)",
								paddingTop: "1.25rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setIsModalOpen(false),
								className: "btn btn-secondary",
								style: {
									padding: "0.75rem 1.5rem",
									borderRadius: "10px"
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								style: {
									padding: "0.75rem 1.75rem",
									borderRadius: "10px",
									fontWeight: 600
								},
								children: editingContact ? "Save Changes" : "Add Contact"
							})]
						})
						]
					})]
				})
			})
		]
	});
}
//#endregion
//#region src/components/TasksHub.jsx
function TasksHub({
	tasks = [],
	leads = [],
	statuses = [],
	savedEstimations = [],
	onOpenEstimationByPhone,
	onUpdateLeadStatus,
	onOpenLeadActivity,
	onAdvanceLeadFollowUp,
	onRescheduleFollowUp,
	onEditLead,
	onViewLead,
	onDeleteLead,
	onAddLead,
	onSaveTask,
	onDeleteTask,
	onToggleTask,
	isModalOpen,
	setIsModalOpen
}) {
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("all");
	const [priorityFilter, setPriorityFilter] = (0, import_react.useState)("all");
	const [boardGroupBy, setBoardGroupBy] = (0, import_react.useState)("followup");
	const [editingTask, setEditingTask] = (0, import_react.useState)(null);
	const [formData, setFormData] = (0, import_react.useState)({
		title: "",
		description: "",
		relatedTo: "",
		relatedType: "Deal",
		dueDate: "",
		priority: "High",
		status: "Pending",
		assignedTo: "Sales Rep",
		type: "Follow-up"
	});
	const openNewTaskModal = () => {
		setEditingTask(null);
		setFormData({
			title: "",
			description: "",
			relatedTo: "",
			relatedType: "Deal",
			dueDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
			priority: "High",
			status: "Pending",
			assignedTo: "Sales Rep",
			type: "Follow-up"
		});
		setIsModalOpen(true);
	};
	const openEditModal = (task) => {
		setEditingTask(task);
		setFormData({
			title: task.title || "",
			description: task.description || "",
			relatedTo: task.relatedTo || "",
			relatedType: task.relatedType || "Deal",
			dueDate: task.dueDate || "",
			priority: task.priority || "High",
			status: task.status || "Pending",
			assignedTo: task.assignedTo || "Sales Rep",
			type: task.type || "Follow-up"
		});
		setIsModalOpen(true);
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		if (!formData.title) {
			alert("Task Title is required.");
			return;
		}
		onSaveTask({
			id: editingTask ? editingTask.id : `task-${Date.now()}`,
			title: formData.title,
			description: formData.description,
			relatedTo: formData.relatedTo,
			relatedType: formData.relatedType,
			dueDate: formData.dueDate,
			priority: formData.priority,
			status: formData.status,
			assignedTo: formData.assignedTo,
			type: formData.type,
			completedAt: formData.status === "Completed" ? editingTask?.completedAt || (/* @__PURE__ */ new Date()).toISOString() : null
		});
		setIsModalOpen(false);
	};
	const filteredTasks = (0, import_react.useMemo)(() => {
		return tasks.filter((task) => {
			const matchesSearch = (task.title || "").toLowerCase().includes(searchQuery.toLowerCase()) || (task.description || "").toLowerCase().includes(searchQuery.toLowerCase()) || (task.relatedTo || "").toLowerCase().includes(searchQuery.toLowerCase());
			const matchesStatus = statusFilter === "all" || task.status === statusFilter;
			const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
			return matchesSearch && matchesStatus && matchesPriority;
		});
	}, [
		tasks,
		searchQuery,
		statusFilter,
		priorityFilter
	]);
	const stats = (0, import_react.useMemo)(() => {
		const todayStart = /* @__PURE__ */ new Date();
		todayStart.setHours(0, 0, 0, 0);
		const weekAgo = new Date(todayStart);
		weekAgo.setDate(weekAgo.getDate() - 7);
		const inactiveStatuses = /* @__PURE__ */ new Set(["Closed", "Dead Lead", "Fake Lead"]);
		const activeFollowUpLeads = (leads || []).filter((l) => l.followUpDate && !inactiveStatuses.has(l.status));
		const urgentLeads = activeFollowUpLeads.filter((l) => {
			const fd = new Date(l.followUpDate);
			if (isNaN(fd.getTime())) return false;
			fd.setHours(0, 0, 0, 0);
			return fd <= todayStart;
		});
		const recentLeadActivities = (leads || []).filter((l) =>
			(l.history || []).some((h) => {
				if (!h.date) return false;
				const hd = new Date(h.date);
				if (isNaN(hd.getTime())) return false;
				hd.setHours(0, 0, 0, 0);
				return hd >= weekAgo;
			})
		).length;
		const standaloneTasks = tasks.filter((t) => !t.leadId);
		return {
			total: standaloneTasks.length + activeFollowUpLeads.length + tasks.filter((t) => t.leadId && t.status === "Completed").length,
			pending: standaloneTasks.filter((t) => t.status === "Pending").length + activeFollowUpLeads.length,
			urgent: standaloneTasks.filter((t) => t.priority === "Urgent" && t.status !== "Completed").length + urgentLeads.length,
			completed: tasks.filter((t) => t.status === "Completed").length + recentLeadActivities
		};
	}, [tasks, leads]);
	const getTypeIcon = (type) => {
		switch ((type || "").toLowerCase()) {
			case "call": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Phone, {
				size: 15,
				style: { color: "#60a5fa" }
			});
			case "meeting": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Video, {
				size: 15,
				style: { color: "#a78bfa" }
			});
			case "proposal": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, {
				size: 15,
				style: { color: "#fbbf24" }
			});
			default: return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Clock, {
				size: 15,
				style: { color: "#34d399" }
			});
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "crm-hub tasks-hub",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "stats-grid",
			style: { marginBottom: "1.75rem" },
			children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Pending Tasks"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(59, 130, 246, 0.15)",
							color: "#60a5fa"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Clock, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: stats.pending
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "var(--text-muted)",
							fontSize: "0.85rem"
						},
						children: "Awaiting Execution"
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Urgent Actions"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(239, 68, 68, 0.15)",
							color: "#f87171"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertTriangle, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					style: { color: "#f87171" },
					children: stats.urgent
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-trend negative",
						children: "High Priority Deals"
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Completed Today/This Week"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(16, 185, 129, 0.15)",
							color: "#34d399"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle2, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					style: { color: "#34d399" },
					children: stats.completed
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-trend positive",
						children: "Closed Loop Activities"
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Total CRM Tasks"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(168, 85, 247, 0.15)",
							color: "#c084fc"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckSquare, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: stats.total
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "var(--text-muted)",
							fontSize: "0.85rem"
						},
						children: "Schedule & Calendar"
					})
				})
				]
			})
			]
		}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "action-bar",
			style: {
				display: "flex",
				gap: "1rem",
				flexWrap: "wrap",
				alignItems: "center",
				justifyContent: "space-between",
				marginBottom: "1.5rem"
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					gap: "0.75rem",
					flex: 1,
					minWidth: "300px"
				},
				children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "search-box",
					style: {
						flex: 1,
						position: "relative"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Search, {
						size: 18,
						style: {
							position: "absolute",
							left: "1rem",
							top: "50%",
							transform: "translateY(-50%)",
							color: "var(--text-muted)"
						}
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						placeholder: "Search active leads by name, phone, location, source...",
						value: searchQuery,
						onChange: (e) => setSearchQuery(e.target.value),
						className: "search-input",
						style: {
							width: "100%",
							paddingLeft: "2.75rem",
							height: "44px",
							background: "#ffffff",
							border: "1px solid #cbd5e1",
							borderRadius: "10px",
							color: "#0f172a"
						}
					})]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: statusFilter,
					onChange: (e) => setStatusFilter(e.target.value),
					style: {
						padding: "0 1rem",
						height: "44px",
						background: "#ffffff",
						border: "1px solid #cbd5e1",
						borderRadius: "10px",
						color: "#0f172a",
						cursor: "pointer"
					},
					children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "all",
						children: "All Statuses"
					}),
						(statuses.length > 0 ? statuses : [
							{ value: "New" },
							{ value: "Contacted" },
							{ value: "In Progress" },
							{ value: "Requirement Received" },
							{ value: "Quote Sended" },
							{ value: "Quote Revised" },
							{ value: "Closed" },
							{ value: "Dead Lead" },
							{ value: "Fake Lead" }
						]).map((st) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
							value: st.value,
							children: st.value
						}, st.value))
					]
				})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					alignItems: "center",
					gap: "0.65rem",
					flexWrap: "wrap"
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "inline-flex",
							background: "#f1f5f9",
							padding: "3px",
							borderRadius: "10px",
							border: "1px solid #cbd5e1"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setBoardGroupBy("followup"),
								style: {
									padding: "7px 12px",
									borderRadius: "8px",
									border: "none",
									fontSize: "0.8rem",
									fontWeight: 600,
									cursor: "pointer",
									background: boardGroupBy === "followup" ? "#ffffff" : "transparent",
									color: boardGroupBy === "followup" ? "#0f172a" : "#64748b",
									boxShadow: boardGroupBy === "followup" ? "0 1px 2px rgba(0,0,0,0.08)" : "none"
								},
								children: "Follow-up Columns"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setBoardGroupBy("status"),
								style: {
									padding: "7px 12px",
									borderRadius: "8px",
									border: "none",
									fontSize: "0.8rem",
									fontWeight: 600,
									cursor: "pointer",
									background: boardGroupBy === "status" ? "#ffffff" : "transparent",
									color: boardGroupBy === "status" ? "#0f172a" : "#64748b",
									boxShadow: boardGroupBy === "status" ? "0 1px 2px rgba(0,0,0,0.08)" : "none"
								},
								children: "Pipeline Columns"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						className: "btn btn-primary",
						onClick: () => (onAddLead ? onAddLead() : openNewTaskModal()),
						style: {
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							height: "44px",
							padding: "0 1.25rem",
							borderRadius: "10px",
							fontWeight: 600
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " New Lead"]
					})
				]
			})]
		}),
			(() => {
				const q = searchQuery.trim().toLowerCase();
				const matchedLeads = leads.filter((lead) => {
					const matchesSearch = !q || (lead.name || "").toLowerCase().includes(q) || (lead.phone || "").includes(q) || (lead.place || "").toLowerCase().includes(q) || (lead.source || "").toLowerCase().includes(q);
					const matchesStatus = statusFilter === "all" || lead.status === statusFilter || (statusFilter === "Quote Sended" && lead.status === "Quote Sent");
					return matchesSearch && matchesStatus;
				});
				const statusList = statuses.length > 0 ? statuses : [
					{ value: "New", color: "new" },
					{ value: "Contacted", color: "contacted" },
					{ value: "In Progress", color: "progress" },
					{ value: "Requirement Received", color: "quote-received" },
					{ value: "Quote Sended", color: "quote-sent" },
					{ value: "Quote Revised", color: "quote-revised" },
					{ value: "Closed", color: "closed" },
					{ value: "Dead Lead", color: "dead" },
					{ value: "Fake Lead", color: "fake" }
				];
				const headerColors = {
					"New": "#3b82f6",
					"Contacted": "#8b5cf6",
					"In Progress": "#f59e0b",
					"Requirement Received": "#06b6d4",
					"Quote Sended": "#a855f7",
					"Quote Revised": "#ec4899",
					"Closed": "#10b981",
					"Dead Lead": "#64748b",
					"Fake Lead": "#ef4444"
				};
				const todayStart = /* @__PURE__ */ new Date();
				todayStart.setHours(0, 0, 0, 0);
				const inactiveStatuses = /* @__PURE__ */ new Set(["Closed", "Dead Lead", "Fake Lead"]);
				const getLeadDiffDays = (lead) => {
					if (!lead.followUpDate) return null;
					const fd = new Date(lead.followUpDate);
					if (isNaN(fd.getTime())) return null;
					fd.setHours(0, 0, 0, 0);
					return Math.round((fd - todayStart) / (1e3 * 60 * 60 * 24));
				};
				const columns = boardGroupBy === "followup" ? [
					{
						key: "due-today",
						title: "Due Today",
						accent: "#f59e0b",
						leads: matchedLeads.filter((l) => !inactiveStatuses.has(l.status) && getLeadDiffDays(l) === 0)
					},
					{
						key: "overdue",
						title: "Overdue",
						accent: "#ef4444",
						leads: matchedLeads.filter((l) => {
							const d = getLeadDiffDays(l);
							return !inactiveStatuses.has(l.status) && d !== null && d < 0;
						})
					},
					{
						key: "tomorrow",
						title: "Tomorrow",
						accent: "#3b82f6",
						leads: matchedLeads.filter((l) => !inactiveStatuses.has(l.status) && getLeadDiffDays(l) === 1)
					},
					{
						key: "next-3-days",
						title: "Next 3 Days",
						accent: "#8b5cf6",
						leads: matchedLeads.filter((l) => {
							const d = getLeadDiffDays(l);
							return !inactiveStatuses.has(l.status) && d !== null && d >= 2 && d <= 3;
						})
					},
					{
						key: "upcoming",
						title: "Upcoming",
						accent: "#10b981",
						leads: matchedLeads.filter((l) => {
							const d = getLeadDiffDays(l);
							return !inactiveStatuses.has(l.status) && d !== null && d > 3;
						})
					},
					{
						key: "no-date",
						title: "No Follow-up Date",
						accent: "#64748b",
						leads: matchedLeads.filter((l) => !inactiveStatuses.has(l.status) && getLeadDiffDays(l) === null)
					},
					{
						key: "inactive",
						title: "Closed / Inactive",
						accent: "#94a3b8",
						leads: matchedLeads.filter((l) => inactiveStatuses.has(l.status))
					}
				] : statusList.map((st) => ({
					key: st.value,
					title: st.value,
					accent: headerColors[st.value] || "#26c6da",
					leads: matchedLeads.filter((l) => l.status === st.value || (st.value === "Quote Sended" && l.status === "Quote Sent") || (st.value === "Requirement Received" && l.status === "Quote Received"))
				}));
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "zoho-tasks-board",
					children: columns.map((col) => {
						const colLeads = col.leads;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "zoho-tasks-col",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "zoho-tasks-col-header",
								style: { borderTopColor: col.accent },
								children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: col.title }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "zoho-tasks-col-count",
									children: colLeads.length
								})
								]
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "zoho-tasks-col-body",
								children: colLeads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "zoho-tasks-empty",
									children: "No Leads found."
								}) : colLeads.map((lead) => {
									let overdueDays = null;
									if (lead.followUpDate) {
										const fd = new Date(lead.followUpDate);
										if (!isNaN(fd.getTime())) {
											fd.setHours(0, 0, 0, 0);
											const diff = Math.round((fd - todayStart) / (1e3 * 60 * 60 * 24));
											if (diff < 0) overdueDays = Math.abs(diff);
										}
									}
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "zoho-task-card",
										children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "6px" },
											children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
												className: "zoho-task-card-title",
												style: { cursor: "pointer" },
												onClick: () => onOpenLeadActivity && onOpenLeadActivity(lead),
												title: "Click to update activity",
												children: lead.name
											}),
												overdueDays !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													style: {
														fontSize: "0.68rem",
														fontWeight: 700,
														padding: "2px 6px",
														borderRadius: "6px",
														background: "#fee2e2",
														color: "#dc2626",
														whiteSpace: "nowrap"
													},
													children: `Overdue ${overdueDays}d`
												})
											]
										}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => onOpenLeadActivity && onOpenLeadActivity(lead),
											style: {
												border: "none",
												background: "#eff6ff",
												color: "#2563eb",
												fontSize: "0.72rem",
												fontWeight: 600,
												padding: "3px 8px",
												borderRadius: "6px",
												cursor: "pointer",
												width: "fit-content",
												marginTop: "2px"
											},
											children: "⚡ Click to Update Activity"
										}),
										(() => {
											const cleanD = (v) => String(v || "").replace(/\D/g, "").slice(-10);
											const tDigits = cleanD(lead.phone);
											const matchedEst = tDigits.length >= 10 ? savedEstimations.find((e) => cleanD(e.phone) === tDigits) : null;
											if (!onOpenEstimationByPhone) return null;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: (e) => {
													e.stopPropagation();
													onOpenEstimationByPhone(lead.phone || "", lead.name || "");
												},
												title: matchedEst ? `Open Estimation ${matchedEst.estNo} (verified by phone)` : "Create Estimation for this lead",
												style: {
													border: matchedEst ? "1px solid #86efac" : "1px solid #c7d2fe",
													background: matchedEst ? "#f0fdf4" : "#eef2ff",
													color: matchedEst ? "#15803d" : "#4338ca",
													fontSize: "0.7rem",
													fontWeight: 700,
													padding: "3px 8px",
													borderRadius: "6px",
													cursor: "pointer",
													width: "fit-content",
													marginTop: "2px"
												},
												children: matchedEst ? `📄 ${matchedEst.estNo} · ₹${Number(matchedEst.grandTotal || 0).toLocaleString("en-IN")}` : "+ Create Estimation"
											});
										})(),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "zoho-task-card-meta",
											children: lead.phone || "No phone"
										}),
											lead.place && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "zoho-task-card-meta",
												style: { color: "#64748b" },
												children: `📍 ${lead.place}`
											}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "zoho-task-card-meta",
												style: { color: "#64748b", fontSize: "0.75rem" },
												children: [
													lead.source || "Google",
													lead.startDate || lead.date ? ` • Start: ${lead.startDate || lead.date}` : ""
												]
											}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "flex",
													alignItems: "center",
													gap: "6px",
													marginTop: "2px"
												},
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														style: {
															fontSize: "0.75rem",
															fontWeight: 600,
															color: "#475569",
															whiteSpace: "nowrap"
														},
														children: (lead.followUpStage || 0) >= 7
															? "Final Follow-up Completed"
															: lead.followUpStage === 6
																? "Final Follow-up:"
																: [
																	"Follow-up ",
																	lead.followUpStage !== void 0 ? lead.followUpStage + 1 : 1,
																	":"
																]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "date",
														value: lead.followUpDate || "",
														onChange: (e) => onRescheduleFollowUp && onRescheduleFollowUp(lead.id, e.target.value),
														onClick: (e) => e.stopPropagation(),
														title: "Click to edit follow-up date directly",
														style: {
															flex: 1,
															minWidth: 0,
															padding: "2px 6px",
															fontSize: "0.75rem",
															borderRadius: "6px",
															border: "1px solid #cbd5e1",
															background: "#ffffff",
															color: "#0f172a",
															cursor: "pointer"
														}
													})
												]
											}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: lead.status === "Quote Sent" ? "Quote Sended" : lead.status,
												onChange: (e) => onUpdateLeadStatus && onUpdateLeadStatus(lead.id, e.target.value),
												style: {
													marginTop: "4px",
													width: "100%",
													padding: "4px 8px",
													borderRadius: "6px",
													border: "1px solid #cbd5e1",
													background: "#f8fafc",
													color: "#0f172a",
													fontSize: "0.78rem",
													fontWeight: 600,
													cursor: "pointer"
												},
												children: statusList.map((opt) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
													value: opt.value,
													children: opt.value
												}, opt.value))
											}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "zoho-task-card-footer",
												children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: { display: "flex", gap: "4px" },
													children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
														href: `tel:${lead.phone}`,
														title: "Call Lead",
														style: {
															display: "inline-flex",
															alignItems: "center",
															justifyContent: "center",
															width: "26px",
															height: "26px",
															borderRadius: "6px",
															background: "#f8fafc",
															border: "1px solid #e2e8f0",
															color: "#2563eb"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneCall, { size: 13 })
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
														href: `https://wa.me/${(lead.phone || "").replace(/[^0-9]/g, "")}`,
														target: "_blank",
														rel: "noreferrer",
														title: "WhatsApp",
														style: {
															display: "inline-flex",
															alignItems: "center",
															justifyContent: "center",
															width: "26px",
															height: "26px",
															borderRadius: "6px",
															background: "#f0fdf4",
															border: "1px solid #bbf7d0",
															color: "#16a34a"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageSquare, { size: 13 })
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => onAdvanceLeadFollowUp && onAdvanceLeadFollowUp(lead),
														title: "1-Click Advance Follow-up",
														style: {
															display: "inline-flex",
															alignItems: "center",
															justifyContent: "center",
															width: "26px",
															height: "26px",
															borderRadius: "6px",
															background: "#ecfdf5",
															border: "1px solid #a7f3d0",
															color: "#059669",
															cursor: "pointer"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle2, { size: 13 })
													})
													]
												}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: { display: "flex", gap: "4px" },
													children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => onViewLead && onViewLead(lead.id),
														title: "View Profile",
														style: {
															background: "#f8fafc",
															border: "1px solid #e2e8f0",
															borderRadius: "6px",
															color: "#2563eb",
															cursor: "pointer",
															padding: "4px 6px"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { size: 13 })
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => onEditLead && onEditLead(lead),
														title: "Edit Lead",
														style: {
															background: "#f8fafc",
															border: "1px solid #e2e8f0",
															borderRadius: "6px",
															color: "#d97706",
															cursor: "pointer",
															padding: "4px 6px"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 13 })
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => onDeleteLead && onDeleteLead(lead.id),
														title: "Delete Lead",
														style: {
															background: "#fef2f2",
															border: "1px solid #fecaca",
															borderRadius: "6px",
															color: "#dc2626",
															cursor: "pointer",
															padding: "4px 6px"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 13 })
													})
													]
												})
												]
											})
										]
									}, lead.id);
								})
							})
							]
						}, col.key);
					})
				});
			})(),
			isModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				style: {
					position: "fixed",
					inset: 0,
					background: "rgba(0,0,0,0.7)",
					backdropFilter: "blur(8px)",
					zIndex: 1e3,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					padding: "1rem"
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-card",
					style: {
						background: "#0b1329",
						border: "1px solid var(--border)",
						borderRadius: "20px",
						width: "100%",
						maxWidth: "540px",
						maxHeight: "90vh",
						overflowY: "auto",
						padding: "2rem",
						boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "1.5rem",
							borderBottom: "1px solid var(--border)",
							paddingBottom: "1rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							style: {
								fontSize: "1.25rem",
								fontWeight: 700,
								color: "#fff"
							},
							children: editingTask ? "Edit Task" : "Schedule CRM Activity"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setIsModalOpen(false),
							style: {
								background: "transparent",
								border: "none",
								color: "var(--text-muted)",
								cursor: "pointer",
								fontSize: "1.25rem"
							},
							children: "✕"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.2rem"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Task Title *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								placeholder: "e.g. Follow-up demo call with Client",
								value: formData.title,
								onChange: (e) => setFormData({
									...formData,
									title: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								}
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Description / Agenda"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: "2",
								placeholder: "Discussion points, preparation, or action requirements...",
								value: formData.description,
								onChange: (e) => setFormData({
									...formData,
									description: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								}
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Related Contact / Company"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "e.g. Apex Logistics",
									value: formData.relatedTo,
									onChange: (e) => setFormData({
										...formData,
										relatedTo: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Related Entity Type"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: formData.relatedType,
									onChange: (e) => setFormData({
										...formData,
										relatedType: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Deal",
										children: "Deal"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Lead",
										children: "Lead"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Contact",
										children: "Contact"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "General",
										children: "General"
									})
									]
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Activity Type"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: formData.type,
									onChange: (e) => setFormData({
										...formData,
										type: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Follow-up",
										children: "Follow-up"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Call",
										children: "Call"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Meeting",
										children: "Meeting"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Proposal",
										children: "Proposal"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Email",
										children: "Email"
									})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Priority Level"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: formData.priority,
									onChange: (e) => setFormData({
										...formData,
										priority: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Urgent",
										children: "Urgent"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "High",
										children: "High"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Medium",
										children: "Medium"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Low",
										children: "Low"
									})
									]
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Due Date"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: formData.dueDate,
									onChange: (e) => setFormData({
										...formData,
										dueDate: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.85rem",
										color: "var(--text-muted)",
										marginBottom: "6px"
									},
									children: "Status"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: formData.status,
									onChange: (e) => setFormData({
										...formData,
										status: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.75rem 1rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Pending",
										children: "Pending"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "In Progress",
										children: "In Progress"
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Completed",
										children: "Completed"
									})
									]
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								marginTop: "1rem",
								borderTop: "1px solid var(--border)",
								paddingTop: "1.25rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setIsModalOpen(false),
								className: "btn btn-secondary",
								style: {
									padding: "0.75rem 1.5rem",
									borderRadius: "10px"
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								style: {
									padding: "0.75rem 1.75rem",
									borderRadius: "10px",
									fontWeight: 600
								},
								children: editingTask ? "Save Changes" : "Schedule Task"
							})]
						})
						]
					})]
				})
			})
		]
	});
}
//#endregion
//#region src/components/QuotationsHub.jsx
function QuotationsHub({ quotes = [], companyName = "LeadPro Enterprise", onSaveQuote, onDeleteQuote, onOpenWhatsApp, isModalOpen, setIsModalOpen }) {
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("all");
	const [editingQuote, setEditingQuote] = (0, import_react.useState)(null);
	const [previewQuote, setPreviewQuote] = (0, import_react.useState)(null);
	const [isClientDetailsCollapsed, setIsClientDetailsCollapsed] = (0, import_react.useState)(false);
	const [formData, setFormData] = (0, import_react.useState)({
		quoteNumber: "",
		clientName: "",
		clientCompany: "",
		location: "",
		clientEmail: "",
		clientPhone: "",
		issueDate: "",
		validUntil: "",
		status: "Draft",
		currency: "INR",
		taxRate: 18,
		discountRate: 0,
		notes: "",
		items: [{
			id: "item-1",
			description: "Software Development & CRM License",
			qty: 1,
			rate: 5e4,
			total: 5e4
		}]
	});
	const openNewQuoteModal = (prefill = null) => {
		setEditingQuote(null);
		const dateStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
		const validStr = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
		setFormData({
			quoteNumber: `LP-QT-${(/* @__PURE__ */ new Date()).getFullYear()}-${String(quotes.length + 1).padStart(3, "0")}`,
			clientName: prefill?.contactName || prefill?.company || "",
			clientCompany: prefill?.company || prefill?.contactName || "",
			location: prefill?.place || "",
			clientEmail: prefill?.contactEmail || "",
			clientPhone: prefill?.contactPhone || "",
			issueDate: dateStr,
			validUntil: validStr,
			status: "Draft",
			currency: "INR",
			taxRate: 18,
			discountRate: 0,
			notes: "Payment terms: 50% advance on approval, 50% upon deployment. Validity: 30 days.",
			items: [{
				id: `item-${Date.now()}`,
				description: prefill?.title || "CRM & Software Solutions",
				qty: 1,
				rate: prefill?.value || 5e4,
				total: prefill?.value || 5e4
			}]
		});
		setIsModalOpen(true);
	};
	const openEditModal = (quote) => {
		setEditingQuote(quote);
		setFormData({
			quoteNumber: quote.quoteNumber || "",
			clientName: quote.clientName || quote.clientCompany || "",
			clientCompany: quote.clientCompany || quote.clientName || "",
			location: quote.location || "",
			clientEmail: quote.clientEmail || "",
			clientPhone: quote.clientPhone || "",
			issueDate: quote.issueDate || "",
			validUntil: quote.validUntil || "",
			status: quote.status || "Draft",
			currency: quote.currency || "INR",
			taxRate: quote.taxRate !== void 0 ? quote.taxRate : 18,
			discountRate: quote.discountRate !== void 0 ? quote.discountRate : 0,
			notes: quote.notes || "",
			items: quote.items && quote.items.length > 0 ? quote.items : [{
				id: "item-1",
				description: "Service Line Item",
				qty: 1,
				rate: 1e4,
				total: 1e4
			}]
		});
		setIsModalOpen(true);
	};
	const handleItemChange = (index, field, value) => {
		const updatedItems = [...formData.items];
		updatedItems[index][field] = value;
		if (field === "qty" || field === "rate") {
			const q = parseFloat(updatedItems[index].qty) || 0;
			const r = parseFloat(updatedItems[index].rate) || 0;
			updatedItems[index].total = Math.round(q * r);
		}
		setFormData({
			...formData,
			items: updatedItems
		});
	};
	const addItemRow = () => {
		setFormData({
			...formData,
			items: [...formData.items, {
				id: `item-${Date.now()}`,
				description: "",
				qty: 1,
				rate: 0,
				total: 0
			}]
		});
	};
	const removeItemRow = (index) => {
		if (formData.items.length <= 1) return;
		setFormData({
			...formData,
			items: formData.items.filter((_, idx) => idx !== index)
		});
	};
	const calculatedSubtotal = (0, import_react.useMemo)(() => {
		return formData.items.reduce((sum, it) => sum + (parseFloat(it.total) || 0), 0);
	}, [formData.items]);
	const calculatedDiscount = (0, import_react.useMemo)(() => {
		return Math.round(calculatedSubtotal * ((parseFloat(formData.discountRate) || 0) / 100));
	}, [calculatedSubtotal, formData.discountRate]);
	const taxableAmount = calculatedSubtotal - calculatedDiscount;
	const calculatedTax = (0, import_react.useMemo)(() => {
		return Math.round(taxableAmount * ((parseFloat(formData.taxRate) || 0) / 100));
	}, [taxableAmount, formData.taxRate]);
	const calculatedGrandTotal = taxableAmount + calculatedTax;
	const handleSubmit = (e) => {
		e.preventDefault();
		const customerName = formData.clientName || formData.clientCompany;
		if (!formData.quoteNumber || !customerName) {
			alert("Quote number and customer name are required.");
			return;
		}
		onSaveQuote({
			id: editingQuote ? editingQuote.id : `quote-${Date.now()}`,
			quoteNumber: formData.quoteNumber,
			clientName: customerName,
			clientCompany: customerName,
			location: formData.location || "",
			clientEmail: formData.clientEmail || "",
			clientPhone: formData.clientPhone || "",
			issueDate: formData.issueDate,
			validUntil: formData.validUntil,
			status: formData.status,
			currency: formData.currency,
			items: formData.items,
			subtotal: calculatedSubtotal,
			discountRate: parseFloat(formData.discountRate) || 0,
			discountAmount: calculatedDiscount,
			taxRate: parseFloat(formData.taxRate) || 0,
			taxAmount: calculatedTax,
			grandTotal: calculatedGrandTotal,
			notes: formData.notes,
			createdAt: editingQuote ? editingQuote.createdAt : (/* @__PURE__ */ new Date()).toISOString()
		});
		setIsModalOpen(false);
	};
	const filteredQuotes = (0, import_react.useMemo)(() => {
		return quotes.filter((q) => {
			const matchesSearch = (q.quoteNumber || "").toLowerCase().includes(searchQuery.toLowerCase()) || (q.clientCompany || "").toLowerCase().includes(searchQuery.toLowerCase()) || (q.clientName || "").toLowerCase().includes(searchQuery.toLowerCase());
			const matchesStatus = statusFilter === "all" || q.status === statusFilter;
			return matchesSearch && matchesStatus;
		});
	}, [
		quotes,
		searchQuery,
		statusFilter
	]);
	const metrics = (0, import_react.useMemo)(() => {
		const totalVolume = quotes.reduce((sum, q) => sum + (Number(q.grandTotal) || 0), 0);
		const acceptedVal = quotes.filter((q) => q.status === "Accepted").reduce((sum, q) => sum + (Number(q.grandTotal) || 0), 0);
		const pendingVal = quotes.filter((q) => q.status === "Sent" || q.status === "Draft").reduce((sum, q) => sum + (Number(q.grandTotal) || 0), 0);
		const acceptedCount = quotes.filter((q) => q.status === "Accepted").length;
		const totalCount = quotes.length;
		return {
			totalVolume,
			acceptedVal,
			pendingVal,
			rate: totalCount > 0 ? Math.round(acceptedCount / totalCount * 100) : 0
		};
	}, [quotes]);
	const formatCurrency = (val) => {
		return new Intl.NumberFormat("en-IN", {
			style: "currency",
			currency: "INR",
			maximumFractionDigits: 0
		}).format(val || 0);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "crm-hub quotations-hub",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "stats-grid",
			style: { marginBottom: "1.75rem" },
			children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Total Quoted Pipeline"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(59, 130, 246, 0.15)",
							color: "#60a5fa"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: formatCurrency(metrics.totalVolume)
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						style: {
							color: "var(--text-muted)",
							fontSize: "0.85rem"
						},
						children: [quotes.length, " Commercial Quotes"]
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Accepted Deals Value"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(16, 185, 129, 0.15)",
							color: "#34d399"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					style: { color: "#34d399" },
					children: formatCurrency(metrics.acceptedVal)
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-trend positive",
						children: "Converted to Revenue"
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Pending Client Decision"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(245, 158, 11, 0.15)",
							color: "#fbbf24"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Clock, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-value",
					children: formatCurrency(metrics.pendingVal)
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "#fbbf24",
							fontSize: "0.85rem"
						},
						children: "Awaiting Approval"
					})
				})
				]
			}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stat-card",
				children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "stat-title",
						children: "Quote Win Ratio"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "stat-icon",
						style: {
							background: "rgba(168, 85, 247, 0.15)",
							color: "#c084fc"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Percent, { size: 20 })
					})]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "stat-value",
					children: [metrics.rate, "%"]
				}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "stat-footer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						style: {
							color: "var(--text-muted)",
							fontSize: "0.85rem"
						},
						children: "Acceptance Rate"
					})
				})
				]
			})
			]
		}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "action-bar",
			style: {
				display: "flex",
				gap: "1rem",
				flexWrap: "wrap",
				alignItems: "center",
				justifyContent: "space-between",
				marginBottom: "1.5rem"
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					gap: "0.75rem",
					flex: 1,
					minWidth: "300px"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "search-box",
					style: {
						flex: 1,
						position: "relative"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Search, {
						size: 18,
						style: {
							position: "absolute",
							left: "1rem",
							top: "50%",
							transform: "translateY(-50%)",
							color: "var(--text-muted)"
						}
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						placeholder: "Search quotes by number, company, or contact...",
						value: searchQuery,
						onChange: (e) => setSearchQuery(e.target.value),
						className: "search-input",
						style: {
							width: "100%",
							paddingLeft: "2.75rem",
							height: "44px",
							background: "rgba(15, 23, 42, 0.6)",
							border: "1px solid var(--border)",
							borderRadius: "12px",
							color: "#fff"
						}
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: statusFilter,
					onChange: (e) => setStatusFilter(e.target.value),
					style: {
						padding: "0 1rem",
						height: "44px",
						background: "rgba(15, 23, 42, 0.6)",
						border: "1px solid var(--border)",
						borderRadius: "12px",
						color: "#fff",
						cursor: "pointer"
					},
					children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "all",
						children: "All Statuses"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "Draft",
						children: "Draft"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "Sent",
						children: "Sent"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "Accepted",
						children: "Accepted"
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "Declined",
						children: "Declined"
					})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				className: "btn btn-primary",
				onClick: () => openNewQuoteModal(),
				style: {
					display: "flex",
					alignItems: "center",
					gap: "0.5rem",
					height: "44px",
					padding: "0 1.25rem",
					borderRadius: "12px",
					fontWeight: 600
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " Create Quotation"]
			})]
		}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "crm-table-container",
			style: {
				background: "var(--bg-card)",
				borderRadius: "16px",
				border: "1px solid var(--border)",
				overflow: "hidden"
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				style: {
					width: "100%",
					borderCollapse: "collapse",
					textAlign: "left",
					fontSize: "0.9rem"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						style: {
							background: "rgba(15, 23, 42, 0.8)",
							borderBottom: "1px solid var(--border)",
							color: "var(--text-muted)"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							style: { padding: "1rem" },
							children: "Quote #"
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							style: { padding: "1rem" },
							children: "Client & Company"
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							style: { padding: "1rem" },
							children: "Total Amount"
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							style: { padding: "1rem" },
							children: "Status"
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							style: { padding: "1rem" },
							children: "Date Issued"
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							style: { padding: "1rem" },
							children: "Valid Until"
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							style: {
								padding: "1rem",
								textAlign: "right"
							},
							children: "Actions"
						})
						]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
					children: filteredQuotes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							colSpan: "7",
							style: {
								padding: "3.5rem",
								textAlign: "center",
								color: "var(--text-muted)"
							},
							children: "No quotations found. Click \"+ Create Quotation\" to build your first quote."
						})
					}) : filteredQuotes.map((quote) => {
						const getStatusColor = (s) => {
							switch (s) {
								case "Accepted": return {
									bg: "rgba(16, 185, 129, 0.2)",
									text: "#34d399",
									border: "rgba(16, 185, 129, 0.3)"
								};
								case "Sent": return {
									bg: "rgba(59, 130, 246, 0.2)",
									text: "#60a5fa",
									border: "rgba(59, 130, 246, 0.3)"
								};
								case "Declined": return {
									bg: "rgba(239, 68, 68, 0.2)",
									text: "#f87171",
									border: "rgba(239, 68, 68, 0.3)"
								};
								default: return {
									bg: "rgba(148, 163, 184, 0.2)",
									text: "#94a3b8",
									border: "rgba(148, 163, 184, 0.3)"
								};
							}
						};
						const sc = getStatusColor(quote.status);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							style: {
								borderBottom: "1px solid rgba(255,255,255,0.04)",
								transition: "background 0.2s"
							},
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								style: { padding: "1rem" },
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										fontWeight: 700,
										color: "#60a5fa",
										display: "flex",
										alignItems: "center",
										gap: "6px"
									},
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 15 }),
										" ",
										quote.quoteNumber
									]
								})
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								style: { padding: "1rem" },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										fontWeight: 600,
										color: "#fff"
									},
									children: quote.clientCompany
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										fontSize: "0.8rem",
										color: "var(--text-muted)"
									},
									children: quote.clientName
								})]
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								style: {
									padding: "1rem",
									fontWeight: 700,
									color: "#34d399",
									fontSize: "0.98rem"
								},
								children: formatCurrency(quote.grandTotal)
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								style: { padding: "1rem" },
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: {
										padding: "4px 10px",
										borderRadius: "8px",
										background: sc.bg,
										color: sc.text,
										fontWeight: 600,
										fontSize: "0.8rem",
										border: `1px solid ${sc.border}`
									},
									children: quote.status
								})
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								style: {
									padding: "1rem",
									color: "var(--text-muted)",
									fontSize: "0.85rem"
								},
								children: quote.issueDate || "—"
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								style: {
									padding: "1rem",
									color: "var(--text-muted)",
									fontSize: "0.85rem"
								},
								children: quote.validUntil || "—"
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								style: {
									padding: "1rem",
									textAlign: "right"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										gap: "8px",
										justifyContent: "flex-end"
									},
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setPreviewQuote(quote),
										className: "btn btn-secondary",
										style: {
											padding: "5px 9px",
											fontSize: "0.75rem",
											background: "rgba(139, 92, 246, 0.15)",
											borderColor: "rgba(139, 92, 246, 0.3)",
											color: "#c084fc"
										},
										title: "Preview & Print PDF",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { size: 14 }), " Preview"]
									}),
										quote.clientPhone && onOpenWhatsApp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => onOpenWhatsApp(quote.clientPhone, quote.clientName, `Hello ${quote.clientName}, please find your official quotation ${quote.quoteNumber} amounting to ${formatCurrency(quote.grandTotal)}. Let us know if you need any adjustments!`),
											className: "btn btn-secondary",
											style: {
												padding: "5px 8px",
												color: "#4ade80",
												background: "rgba(34, 197, 94, 0.15)",
												borderColor: "rgba(34, 197, 94, 0.3)"
											},
											title: "Share on WhatsApp",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 14 })
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => openEditModal(quote),
											className: "btn btn-secondary",
											style: { padding: "5px 8px" },
											title: "Edit Quote",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 14 })
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => onDeleteQuote(quote.id),
											className: "btn btn-danger",
											style: { padding: "5px 8px" },
											title: "Delete Quote",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 14 })
										})
									]
								})
							})
							]
						}, quote.id);
					})
				})]
			})
		}),
			isModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				style: {
					position: "fixed",
					inset: 0,
					background: "rgba(0,0,0,0.75)",
					backdropFilter: "blur(8px)",
					zIndex: 1e3,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					padding: "1rem"
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-card",
					style: {
						background: "#0b1329",
						border: "1px solid var(--border)",
						borderRadius: "20px",
						width: "100%",
						maxWidth: "850px",
						maxHeight: "92vh",
						overflowY: "auto",
						padding: "2rem",
						boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "1.5rem",
							borderBottom: "1px solid var(--border)",
							paddingBottom: "1rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "10px"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, {
								size: 22,
								style: { color: "var(--primary)" }
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								style: {
									fontSize: "1.25rem",
									fontWeight: 700,
									color: "#fff",
									margin: 0
								},
								children: editingQuote ? "Edit Quotation / Invoice" : "New Quotation & Commercial Proposal"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setIsModalOpen(false),
							style: {
								background: "transparent",
								border: "none",
								color: "var(--text-muted)",
								cursor: "pointer",
								fontSize: "1.25rem"
							},
							children: "✕"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.25rem"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "repeat(3, 1fr)",
								gap: "1rem"
							},
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.82rem",
										color: "var(--text-muted)",
										marginBottom: "5px"
									},
									children: "Quote Reference # *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: formData.quoteNumber,
									onChange: (e) => setFormData({
										...formData,
										quoteNumber: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.65rem 0.9rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.82rem",
										color: "var(--text-muted)",
										marginBottom: "5px"
									},
									children: "Issue Date"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: formData.issueDate,
									onChange: (e) => setFormData({
										...formData,
										issueDate: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.65rem 0.9rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.82rem",
										color: "var(--text-muted)",
										marginBottom: "5px"
									},
									children: "Valid Until"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: formData.validUntil,
									onChange: (e) => setFormData({
										...formData,
										validUntil: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.65rem 0.9rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "10px",
										color: "#fff"
									}
								})]
							})
							]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								background: "#0d1322",
								border: "1px solid rgba(255, 255, 255, 0.08)",
								borderRadius: "14px",
								padding: "1.25rem 1.5rem",
								boxShadow: "0 4px 20px rgba(0, 0, 0, 0.25)"
							},
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									alignItems: "center"
								},
								children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										alignItems: "center",
										gap: "0.85rem"
									},
									children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											width: "38px",
											height: "38px",
											borderRadius: "10px",
											background: "rgba(99, 102, 241, 0.12)",
											border: "1px solid rgba(99, 102, 241, 0.25)",
											display: "flex",
											alignItems: "center",
											justifyContent: "center",
											color: "#818cf8",
											flexShrink: 0
										},
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 20 })
									}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												display: "flex",
												alignItems: "center",
												gap: "0.6rem"
											},
											children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												style: {
													margin: 0,
													fontSize: "1.05rem",
													fontWeight: 600,
													color: "#fff"
												},
												children: "Quotation & Client Details"
											}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												style: {
													background: "rgba(59, 130, 246, 0.18)",
													border: "1px solid rgba(59, 130, 246, 0.35)",
													color: "#60a5fa",
													padding: "2px 8px",
													borderRadius: "6px",
													fontSize: "0.78rem",
													fontWeight: 600,
													letterSpacing: "0.03em"
												},
												children: formData.quoteNumber || "EST-2026-392"
											})
											]
										}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											style: {
												margin: "3px 0 0 0",
												fontSize: "0.78rem",
												color: "#94a3b8"
											},
											children: "Client info, estimation reference, location and validity dates"
										})
										]
									})
									]
								}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										alignItems: "center",
										gap: "0.5rem"
									},
									children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setIsClientDetailsCollapsed(!isClientDetailsCollapsed),
										title: isClientDetailsCollapsed ? "Expand" : "Collapse",
										style: {
											width: "32px",
											height: "32px",
											borderRadius: "8px",
											background: "rgba(255, 255, 255, 0.04)",
											border: "1px solid rgba(255, 255, 255, 0.08)",
											color: "#94a3b8",
											display: "flex",
											alignItems: "center",
											justifyContent: "center",
											cursor: "pointer"
										},
										children: isClientDetailsCollapsed
											? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ChevronDown, { size: 16 })
											: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ChevronUp, { size: 16 })
									}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setFormData({ ...formData, clientName: "", clientCompany: "", location: "" }),
										style: {
											display: "flex",
											alignItems: "center",
											gap: "5px",
											padding: "5px 12px",
											borderRadius: "8px",
											background: "rgba(255, 255, 255, 0.04)",
											border: "1px solid rgba(255, 255, 255, 0.08)",
											color: "#cbd5e1",
											fontSize: "0.8rem",
											cursor: "pointer",
											fontWeight: 500
										},
										children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { size: 14 }),
											" Remove"
										]
									})
									]
								})
								]
							}),
								!isClientDetailsCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "grid",
										gridTemplateColumns: "1fr 1fr",
										gap: "1.25rem",
										marginTop: "1.25rem"
									},
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											style: {
												display: "flex",
												alignItems: "center",
												gap: "6px",
												fontSize: "0.82rem",
												color: "#94a3b8",
												marginBottom: "6px",
												fontWeight: 500
											},
											children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.User, { size: 14, color: "#94a3b8" }),
												" Customer Name *"
											]
										}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											required: true,
											placeholder: "Apex Infrastructure & Housing",
											value: formData.clientName || formData.clientCompany || "",
											onChange: (e) => setFormData({
												...formData,
												clientName: e.target.value,
												clientCompany: e.target.value
											}),
											style: {
												width: "100%",
												padding: "0.7rem 0.9rem",
												background: "rgba(10, 15, 29, 0.8)",
												border: "1px solid rgba(59, 130, 246, 0.35)",
												borderRadius: "8px",
												color: "#fff",
												fontSize: "0.9rem",
												outline: "none"
											}
										})
										]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											style: {
												display: "flex",
												alignItems: "center",
												gap: "6px",
												fontSize: "0.82rem",
												color: "#94a3b8",
												marginBottom: "6px",
												fontWeight: 500
											},
											children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { size: 14, color: "#94a3b8" }),
												" Location"
											]
										}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											placeholder: "Green Valley Luxury Villas, Site B",
											value: formData.location || "",
											onChange: (e) => setFormData({
												...formData,
												location: e.target.value
											}),
											style: {
												width: "100%",
												padding: "0.7rem 0.9rem",
												background: "rgba(10, 15, 29, 0.8)",
												border: "1px solid rgba(255, 255, 255, 0.12)",
												borderRadius: "8px",
												color: "#fff",
												fontSize: "0.9rem",
												outline: "none"
											}
										})
										]
									})
									]
								})
							]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									alignItems: "center",
									marginBottom: "0.75rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									style: {
										fontSize: "0.95rem",
										fontWeight: 600,
										color: "#fff",
										margin: 0
									},
									children: "Itemized Deliverables & Pricing"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: addItemRow,
									style: {
										background: "rgba(59, 130, 246, 0.15)",
										border: "1px solid rgba(59, 130, 246, 0.3)",
										color: "#60a5fa",
										padding: "4px 10px",
										borderRadius: "8px",
										fontSize: "0.8rem",
										cursor: "pointer",
										display: "flex",
										alignItems: "center",
										gap: "4px"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 14 }), " Add Line Item"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									display: "flex",
									flexDirection: "column",
									gap: "8px"
								},
								children: formData.items.map((item, idx) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "grid",
										gridTemplateColumns: "4fr 1fr 2fr 2fr auto",
										gap: "8px",
										alignItems: "center"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										placeholder: "Item description or service scope...",
										value: item.description,
										onChange: (e) => handleItemChange(idx, "description", e.target.value),
										style: {
											padding: "0.65rem 0.8rem",
											background: "rgba(15, 23, 42, 0.8)",
											border: "1px solid var(--border)",
											borderRadius: "8px",
											color: "#fff"
										}
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: "1",
										placeholder: "Qty",
										value: item.qty,
										onChange: (e) => handleItemChange(idx, "qty", e.target.value),
										style: {
											padding: "0.65rem 0.5rem",
											background: "rgba(15, 23, 42, 0.8)",
											border: "1px solid var(--border)",
											borderRadius: "8px",
											color: "#fff",
											textAlign: "center"
										}
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: "0",
										placeholder: "Rate ₹",
										value: item.rate,
										onChange: (e) => handleItemChange(idx, "rate", e.target.value),
										style: {
											padding: "0.65rem 0.8rem",
											background: "rgba(15, 23, 42, 0.8)",
											border: "1px solid var(--border)",
											borderRadius: "8px",
											color: "#fff"
										}
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											padding: "0.65rem 0.8rem",
											background: "rgba(255,255,255,0.04)",
											borderRadius: "8px",
											color: "#34d399",
											fontWeight: 600,
											textAlign: "right"
										},
										children: formatCurrency(item.total)
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => removeItemRow(idx),
										style: {
											background: "transparent",
											border: "none",
											color: "#ef4444",
											cursor: "pointer",
											padding: "6px"
										},
										title: "Remove Item",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 16 })
									})
									]
								}, item.id || idx))
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1.2fr 1fr",
								gap: "1.5rem",
								background: "rgba(15, 23, 42, 0.4)",
								padding: "1.25rem",
								borderRadius: "12px",
								border: "1px solid var(--border)"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									style: {
										display: "block",
										fontSize: "0.8rem",
										color: "var(--text-muted)",
										marginBottom: "5px"
									},
									children: "Payment Terms & Conditions"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: "3",
									value: formData.notes,
									onChange: (e) => setFormData({
										...formData,
										notes: e.target.value
									}),
									style: {
										width: "100%",
										padding: "0.65rem 0.8rem",
										background: "rgba(15, 23, 42, 0.8)",
										border: "1px solid var(--border)",
										borderRadius: "8px",
										color: "#fff",
										fontSize: "0.85rem"
									}
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										gap: "1rem",
										marginTop: "0.75rem"
									},
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: { flex: 1 },
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											style: {
												display: "block",
												fontSize: "0.8rem",
												color: "var(--text-muted)",
												marginBottom: "4px"
											},
											children: "Discount (%)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: "0",
											max: "100",
											value: formData.discountRate,
											onChange: (e) => setFormData({
												...formData,
												discountRate: e.target.value
											}),
											style: {
												width: "100%",
												padding: "0.5rem 0.75rem",
												background: "rgba(15, 23, 42, 0.8)",
												border: "1px solid var(--border)",
												borderRadius: "8px",
												color: "#fff"
											}
										})]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: { flex: 1 },
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											style: {
												display: "block",
												fontSize: "0.8rem",
												color: "var(--text-muted)",
												marginBottom: "4px"
											},
											children: "Tax / GST (%)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: "0",
											max: "100",
											value: formData.taxRate,
											onChange: (e) => setFormData({
												...formData,
												taxRate: e.target.value
											}),
											style: {
												width: "100%",
												padding: "0.5rem 0.75rem",
												background: "rgba(15, 23, 42, 0.8)",
												border: "1px solid var(--border)",
												borderRadius: "8px",
												color: "#fff"
											}
										})]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: { flex: 1 },
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											style: {
												display: "block",
												fontSize: "0.8rem",
												color: "var(--text-muted)",
												marginBottom: "4px"
											},
											children: "Status"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: formData.status,
											onChange: (e) => setFormData({
												...formData,
												status: e.target.value
											}),
											style: {
												width: "100%",
												padding: "0.5rem 0.75rem",
												background: "rgba(15, 23, 42, 0.8)",
												border: "1px solid var(--border)",
												borderRadius: "8px",
												color: "#fff"
											},
											children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "Draft",
												children: "Draft"
											}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "Sent",
												children: "Sent"
											}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "Accepted",
												children: "Accepted"
											}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "Declined",
												children: "Declined"
											})
											]
										})]
									})
									]
								})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									flexDirection: "column",
									gap: "8px",
									justifyContent: "center"
								},
								children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										justifyContent: "space-between",
										fontSize: "0.9rem",
										color: "var(--text-muted)"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Subtotal:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										style: { color: "#fff" },
										children: formatCurrency(calculatedSubtotal)
									})]
								}),
									calculatedDiscount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											display: "flex",
											justifyContent: "space-between",
											fontSize: "0.9rem",
											color: "#ef4444"
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											children: [
												"Discount (",
												formData.discountRate,
												"%):"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: ["- ", formatCurrency(calculatedDiscount)] })]
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											display: "flex",
											justifyContent: "space-between",
											fontSize: "0.9rem",
											color: "var(--text-muted)"
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											children: [
												"GST Tax (",
												formData.taxRate,
												"%):"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
											style: { color: "#fff" },
											children: ["+ ", formatCurrency(calculatedTax)]
										})]
									}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											display: "flex",
											justifyContent: "space-between",
											fontSize: "1.2rem",
											fontWeight: 700,
											color: "#34d399",
											borderTop: "1px solid var(--border)",
											paddingTop: "8px",
											marginTop: "4px"
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Grand Total:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatCurrency(calculatedGrandTotal) })]
									})
								]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								borderTop: "1px solid var(--border)",
								paddingTop: "1.25rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setIsModalOpen(false),
								className: "btn btn-secondary",
								style: {
									padding: "0.75rem 1.5rem",
									borderRadius: "10px"
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								style: {
									padding: "0.75rem 1.75rem",
									borderRadius: "10px",
									fontWeight: 600
								},
								children: editingQuote ? "Save Changes" : "Generate Quotation"
							})]
						})
						]
					})]
				})
			}),
			previewQuote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				style: {
					position: "fixed",
					inset: 0,
					background: "rgba(0,0,0,0.85)",
					backdropFilter: "blur(10px)",
					zIndex: 1200,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					padding: "1.5rem"
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						background: "#ffffff",
						color: "#1e293b",
						borderRadius: "16px",
						width: "100%",
						maxWidth: "800px",
						maxHeight: "92vh",
						overflowY: "auto",
						padding: "2.5rem",
						boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.9)",
						position: "relative"
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "no-print",
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "2rem",
							paddingBottom: "1rem",
							borderBottom: "1px solid #e2e8f0"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								gap: "10px"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => window.print(),
								style: {
									background: "#2563eb",
									color: "#fff",
									border: "none",
									padding: "8px 16px",
									borderRadius: "8px",
									display: "flex",
									alignItems: "center",
									gap: "6px",
									cursor: "pointer",
									fontWeight: 600
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Printer, { size: 16 }), " Print / Save PDF"]
							}), previewQuote.clientPhone && onOpenWhatsApp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => onOpenWhatsApp(previewQuote.clientPhone, previewQuote.clientName, `Dear ${previewQuote.clientName}, your quotation ${previewQuote.quoteNumber} has been issued.`),
								style: {
									background: "#16a34a",
									color: "#fff",
									border: "none",
									padding: "8px 16px",
									borderRadius: "8px",
									display: "flex",
									alignItems: "center",
									gap: "6px",
									cursor: "pointer",
									fontWeight: 600
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 16 }), " Send WhatsApp"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setPreviewQuote(null),
							style: {
								background: "#f1f5f9",
								border: "none",
								color: "#475569",
								padding: "6px 12px",
								borderRadius: "8px",
								cursor: "pointer",
								fontWeight: 700
							},
							children: "Close ✕"
						})]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "flex-start",
							marginBottom: "2rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								style: {
									fontSize: "1.8rem",
									fontWeight: 800,
									color: "#0f172a",
									margin: "0 0 4px 0"
								},
								children: companyName
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								style: {
									color: "#64748b",
									fontSize: "0.9rem",
									margin: 0
								},
								children: "Official Commercial Proposal & Quotation"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: { textAlign: "right" },
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									fontSize: "1.4rem",
									fontWeight: 800,
									color: "#2563eb"
								},
								children: previewQuote.quoteNumber
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									fontSize: "0.85rem",
									color: "#64748b"
								},
								children: ["Date: ", previewQuote.issueDate]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									fontSize: "0.85rem",
									color: "#64748b"
								},
								children: ["Valid Till: ", previewQuote.validUntil]
							})
							]
						})]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "grid",
							gridTemplateColumns: "1fr 1fr",
							gap: "2rem",
							marginBottom: "2rem",
							padding: "1.25rem",
							background: "#f8fafc",
							borderRadius: "12px"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									fontSize: "0.75rem",
									textTransform: "uppercase",
									color: "#64748b",
									fontWeight: 700,
									marginBottom: "6px"
								},
								children: "Issued To:"
							}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									fontSize: "1.1rem",
									fontWeight: 700,
									color: "#0f172a"
								},
								children: previewQuote.clientCompany || previewQuote.clientName
							}),
								previewQuote.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										color: "#475569",
										fontSize: "0.85rem",
										marginTop: "2px"
									},
									children: ["📍 ", previewQuote.location]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										color: "#334155",
										fontSize: "0.9rem"
									},
									children: ["Attn: ", previewQuote.clientName || "Authorized Signatory"]
								}),
								previewQuote.clientEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										color: "#64748b",
										fontSize: "0.85rem"
									},
									children: previewQuote.clientEmail
								}),
								previewQuote.clientPhone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										color: "#64748b",
										fontSize: "0.85rem"
									},
									children: previewQuote.clientPhone
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: { textAlign: "right" },
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									fontSize: "0.75rem",
									textTransform: "uppercase",
									color: "#64748b",
									fontWeight: 700,
									marginBottom: "6px"
								},
								children: "Proposal Status:"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								style: {
									display: "inline-block",
									padding: "4px 14px",
									borderRadius: "20px",
									background: "#e0f2fe",
									color: "#0284c7",
									fontWeight: 700,
									fontSize: "0.85rem"
								},
								children: previewQuote.status
							})]
						})]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						style: {
							width: "100%",
							borderCollapse: "collapse",
							marginBottom: "2rem",
							fontSize: "0.92rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								style: {
									background: "#0f172a",
									color: "#fff"
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									style: {
										padding: "10px 14px",
										textAlign: "left"
									},
									children: "Item Description"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									style: {
										padding: "10px 14px",
										textAlign: "center",
										width: "80px"
									},
									children: "Qty"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									style: {
										padding: "10px 14px",
										textAlign: "right",
										width: "120px"
									},
									children: "Rate (₹)"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									style: {
										padding: "10px 14px",
										textAlign: "right",
										width: "140px"
									},
									children: "Amount (₹)"
								})
								]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							children: (previewQuote.items || []).map((it, i) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("tr", {
								style: { borderBottom: "1px solid #e2e8f0" },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									style: {
										padding: "12px 14px",
										color: "#1e293b"
									},
									children: it.description
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									style: {
										padding: "12px 14px",
										textAlign: "center",
										color: "#64748b"
									},
									children: it.qty
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									style: {
										padding: "12px 14px",
										textAlign: "right",
										color: "#334155"
									},
									children: formatCurrency(it.rate)
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									style: {
										padding: "12px 14px",
										textAlign: "right",
										fontWeight: 600,
										color: "#0f172a"
									},
									children: formatCurrency(it.total)
								})
								]
							}, i))
						})]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "flex-start",
							marginBottom: "2rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								flex: 1,
								paddingRight: "2rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									fontSize: "0.8rem",
									fontWeight: 700,
									textTransform: "uppercase",
									color: "#64748b",
									marginBottom: "6px"
								},
								children: "Terms & Notes:"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								style: {
									fontSize: "0.85rem",
									color: "#475569",
									lineHeight: 1.6,
									margin: 0
								},
								children: previewQuote.notes || "All invoices are payable as per agreed milestone terms."
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								width: "280px",
								display: "flex",
								flexDirection: "column",
								gap: "8px"
							},
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									color: "#64748b",
									fontSize: "0.9rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Subtotal:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: {
										color: "#0f172a",
										fontWeight: 600
									},
									children: formatCurrency(previewQuote.subtotal)
								})]
							}),
								previewQuote.discountAmount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										justifyContent: "space-between",
										color: "#dc2626",
										fontSize: "0.9rem"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										children: [
											"Discount (",
											previewQuote.discountRate,
											"%):"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["- ", formatCurrency(previewQuote.discountAmount)] })]
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										justifyContent: "space-between",
										color: "#64748b",
										fontSize: "0.9rem"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										children: [
											"GST (",
											previewQuote.taxRate,
											"%):"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										style: {
											color: "#0f172a",
											fontWeight: 600
										},
										children: ["+ ", formatCurrency(previewQuote.taxAmount)]
									})]
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										justifyContent: "space-between",
										fontSize: "1.2rem",
										fontWeight: 800,
										color: "#0f172a",
										borderTop: "2px solid #0f172a",
										paddingTop: "8px",
										marginTop: "4px"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total Payable:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										style: { color: "#2563eb" },
										children: formatCurrency(previewQuote.grandTotal)
									})]
								})
							]
						})]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							marginTop: "3rem",
							paddingTop: "1.5rem",
							borderTop: "1px solid #e2e8f0",
							color: "#64748b",
							fontSize: "0.85rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [
								"Authorized Signature: _____________________",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: companyName })
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: { textAlign: "right" },
							children: [
								"Client Acceptance: _____________________",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: previewQuote.clientCompany })
							]
						})]
					})
					]
				})
			})
		]
	});
}
//#endregion
//#region src/components/AutomationsHub.jsx
function AutomationsHub({ automations = [], onToggleAutomation, onRunAutomation, onSaveAutomation, onDeleteAutomation, isModalOpen, setIsModalOpen }) {
	const [editingAuto, setEditingAuto] = (0, import_react.useState)(null);
	const [formData, setFormData] = (0, import_react.useState)({
		name: "",
		description: "",
		trigger: "lead_score_high",
		action: "create_urgent_task",
		isActive: true
	});
	const openNewModal = () => {
		setEditingAuto(null);
		setFormData({
			name: "",
			description: "",
			trigger: "lead_score_high",
			action: "create_urgent_task",
			isActive: true
		});
		setIsModalOpen(true);
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		if (!formData.name) return;
		onSaveAutomation({
			id: editingAuto ? editingAuto.id : `auto-${Date.now()}`,
			name: formData.name,
			description: formData.description,
			trigger: formData.trigger,
			action: formData.action,
			isActive: formData.isActive,
			executionCount: editingAuto ? editingAuto.executionCount : 0,
			lastRun: editingAuto ? editingAuto.lastRun : "Never"
		});
		setIsModalOpen(false);
	};
	const triggerLabels = {
		lead_score_high: "When Lead Score reaches >= 70 (Hot Lead)",
		lead_status_closed: "When Lead status changes to \"Closed\"",
		deal_won: "When Deal is moved to \"Closed Won\"",
		quote_expiring_soon: "When Quote is within 3 days of expiration",
		task_overdue: "When a Task becomes overdue",
		high_value_deal: "When Deal Value exceeds ₹1,00,000"
	};
	const actionLabels = {
		create_urgent_task: "Automatically create an Urgent follow-up task",
		mark_deal_won: "Convert or sync Deal to \"Closed Won\"",
		notify_sales_rep: "Send priority alert & WhatsApp notification to Rep",
		tag_vip_account: "Tag Account with #VIP and #KeyAccount",
		generate_draft_quote: "Generate draft quotation template"
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "crm-hub automations-hub",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: {
				background: "linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(168, 85, 247, 0.15))",
				border: "1px solid rgba(139, 92, 246, 0.3)",
				borderRadius: "16px",
				padding: "1.5rem",
				marginBottom: "1.75rem",
				display: "flex",
				justifyContent: "space-between",
				alignItems: "center",
				flexWrap: "wrap",
				gap: "1rem"
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						alignItems: "center",
						gap: "8px",
						marginBottom: "4px"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Zap, {
						size: 22,
						style: { color: "#fbbf24" }
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						style: {
							fontSize: "1.25rem",
							fontWeight: 700,
							color: "#fff",
							margin: 0
						},
						children: "CRM Automation Playbooks & Workflows"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					style: {
						color: "var(--text-muted)",
						fontSize: "0.88rem",
						margin: 0
					},
					children: "Automate routine CRM tasks, follow-up scheduling, and stage transitions without manual input."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				className: "btn btn-primary",
				onClick: openNewModal,
				style: {
					display: "flex",
					alignItems: "center",
					gap: "6px",
					height: "42px",
					padding: "0 1.25rem",
					borderRadius: "10px",
					fontWeight: 600
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " New Workflow Rule"]
			})]
		}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			style: {
				display: "flex",
				flexDirection: "column",
				gap: "1rem"
			},
			children: automations.map((rule) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("div", {
				style: {
					background: "rgba(16, 23, 42, 0.7)",
					backdropFilter: "blur(12px)",
					border: rule.isActive ? "1px solid rgba(99, 102, 241, 0.3)" : "1px solid var(--border)",
					borderRadius: "16px",
					padding: "1.5rem",
					display: "flex",
					flexDirection: "column",
					gap: "1rem",
					boxShadow: "0 4px 20px rgba(0,0,0,0.2)"
				},
				children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						justifyContent: "space-between",
						alignItems: "flex-start"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: "10px"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							style: {
								width: "38px",
								height: "38px",
								borderRadius: "10px",
								background: rule.isActive ? "rgba(99, 102, 241, 0.2)" : "rgba(148, 163, 184, 0.1)",
								color: rule.isActive ? "#818cf8" : "#94a3b8",
								display: "flex",
								alignItems: "center",
								justifyContent: "center"
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Zap, { size: 20 })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								style: {
									fontSize: "1.05rem",
									fontWeight: 700,
									color: "#fff",
									margin: 0
								},
								children: rule.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								style: {
									fontSize: "0.82rem",
									color: "var(--text-muted)",
									margin: 0
								},
								children: rule.description
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: "12px"
						},
						children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => onRunAutomation(rule.id),
							style: {
								background: "rgba(59, 130, 246, 0.15)",
								border: "1px solid rgba(59, 130, 246, 0.3)",
								color: "#60a5fa",
								padding: "6px 12px",
								borderRadius: "8px",
								cursor: "pointer",
								display: "flex",
								alignItems: "center",
								gap: "5px",
								fontSize: "0.8rem",
								fontWeight: 600
							},
							title: "Run Workflow Rule Now",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Play, { size: 13 }), " Test Run"]
						}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => onToggleAutomation(rule.id),
							style: {
								background: rule.isActive ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.1)",
								border: `1px solid ${rule.isActive ? "rgba(16, 185, 129, 0.4)" : "rgba(239, 68, 68, 0.3)"}`,
								color: rule.isActive ? "#34d399" : "#f87171",
								padding: "6px 12px",
								borderRadius: "8px",
								cursor: "pointer",
								fontSize: "0.8rem",
								fontWeight: 600
							},
							children: rule.isActive ? "Active" : "Paused"
						}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => onDeleteAutomation(rule.id),
							style: {
								background: "transparent",
								border: "none",
								color: "#ef4444",
								cursor: "pointer",
								padding: "6px"
							},
							title: "Delete Automation",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 16 })
						})
						]
					})]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						alignItems: "center",
						gap: "12px",
						flexWrap: "wrap",
						background: "rgba(15, 23, 42, 0.5)",
						padding: "0.85rem 1.25rem",
						borderRadius: "12px",
						border: "1px solid var(--border)"
					},
					children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: "8px"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							style: {
								fontSize: "0.75rem",
								textTransform: "uppercase",
								letterSpacing: "0.5px",
								color: "#94a3b8",
								fontWeight: 700
							},
							children: "Trigger:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							style: {
								background: "rgba(59, 130, 246, 0.2)",
								color: "#93c5fd",
								padding: "3px 10px",
								borderRadius: "8px",
								fontSize: "0.82rem",
								fontWeight: 500
							},
							children: triggerLabels[rule.trigger] || rule.trigger
						})]
					}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowRight, {
						size: 16,
						style: { color: "var(--text-muted)" }
					}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: "8px"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							style: {
								fontSize: "0.75rem",
								textTransform: "uppercase",
								letterSpacing: "0.5px",
								color: "#94a3b8",
								fontWeight: 700
							},
							children: "Action:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							style: {
								background: "rgba(168, 85, 247, 0.2)",
								color: "#d8b4fe",
								padding: "3px 10px",
								borderRadius: "8px",
								fontSize: "0.82rem",
								fontWeight: 500
							},
							children: actionLabels[rule.action] || rule.action
						})]
					})
					]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						gap: "1.5rem",
						fontSize: "0.8rem",
						color: "var(--text-muted)"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						children: ["Executed: ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
							style: { color: "#fff" },
							children: [rule.executionCount || 0, " times"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						children: ["Last Run: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							style: { color: "#cbd5e1" },
							children: rule.lastRun ? rule.lastRun.includes("T") ? rule.lastRun.slice(0, 16).replace("T", " ") : rule.lastRun : "Never"
						})]
					})]
				})
				]
			}, rule.id))
		}),
			isModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				style: {
					position: "fixed",
					inset: 0,
					background: "rgba(0,0,0,0.7)",
					backdropFilter: "blur(8px)",
					zIndex: 1e3,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					padding: "1rem"
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-card",
					style: {
						background: "#0b1329",
						border: "1px solid var(--border)",
						borderRadius: "20px",
						width: "100%",
						maxWidth: "540px",
						padding: "2rem"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "1.5rem",
							borderBottom: "1px solid var(--border)",
							paddingBottom: "1rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							style: {
								fontSize: "1.25rem",
								fontWeight: 700,
								color: "#fff",
								margin: 0
							},
							children: "Create Automation Playbook"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setIsModalOpen(false),
							style: {
								background: "transparent",
								border: "none",
								color: "var(--text-muted)",
								cursor: "pointer",
								fontSize: "1.25rem"
							},
							children: "✕"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.2rem"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Rule Name *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								placeholder: "e.g. VIP High Value Alert",
								value: formData.name,
								onChange: (e) => setFormData({
									...formData,
									name: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								}
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Description"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								placeholder: "Explain when and why this workflow fires...",
								value: formData.description,
								onChange: (e) => setFormData({
									...formData,
									description: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								}
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Event Trigger"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: formData.trigger,
								onChange: (e) => setFormData({
									...formData,
									trigger: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "lead_score_high",
									children: "When Lead Score reaches >= 70 (Hot Lead)"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "lead_status_closed",
									children: "When Lead status changes to \"Closed\""
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "deal_won",
									children: "When Deal is moved to \"Closed Won\""
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "quote_expiring_soon",
									children: "When Quote is within 3 days of expiration"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "task_overdue",
									children: "When a Task becomes overdue"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "high_value_deal",
									children: "When Deal Value exceeds ₹1,00,000"
								})
								]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									fontSize: "0.85rem",
									color: "var(--text-muted)",
									marginBottom: "6px"
								},
								children: "Automatic Action"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: formData.action,
								onChange: (e) => setFormData({
									...formData,
									action: e.target.value
								}),
								style: {
									width: "100%",
									padding: "0.75rem 1rem",
									background: "rgba(15, 23, 42, 0.8)",
									border: "1px solid var(--border)",
									borderRadius: "10px",
									color: "#fff"
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "create_urgent_task",
									children: "Automatically create an Urgent follow-up task"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "mark_deal_won",
									children: "Convert or sync Deal to \"Closed Won\""
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "notify_sales_rep",
									children: "Send priority alert & WhatsApp notification to Rep"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "tag_vip_account",
									children: "Tag Account with #VIP and #KeyAccount"
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "generate_draft_quote",
									children: "Generate draft quotation template"
								})
								]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								marginTop: "1rem",
								borderTop: "1px solid var(--border)",
								paddingTop: "1.25rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setIsModalOpen(false),
								className: "btn btn-secondary",
								style: {
									padding: "0.75rem 1.5rem",
									borderRadius: "10px"
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								style: {
									padding: "0.75rem 1.75rem",
									borderRadius: "10px",
									fontWeight: 600
								},
								children: "Create Playbook"
							})]
						})
						]
					})]
				})
			})
		]
	});
}
//#endregion
//#region src/components/CommandBar.jsx
function CommandBar({ isOpen, onClose, leads = [], deals = [], contacts = [], tasks = [], quotes = [], onSelectLead, onNavigateTab }) {
	const [query, setQuery] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		const handleKeyDown = (e) => {
			if ((e.metaKey || e.ctrlKey) && e.key === "k") {
				e.preventDefault();
				if (isOpen) onClose();
				else setQuery("");
			}
			if (e.key === "Escape" && isOpen) onClose();
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [isOpen, onClose]);
	const searchResults = (0, import_react.useMemo)(() => {
		if (!query.trim()) return [];
		const q = query.toLowerCase();
		const matchedLeads = leads.filter((l) => (l.name || "").toLowerCase().includes(q) || (l.phone || "").includes(q) || (l.company || "").toLowerCase().includes(q)).slice(0, 4).map((l) => ({
			type: "lead",
			title: l.name,
			sub: `${l.phone || ""} • ${l.company || ""} • ${l.category || "Lead"}`,
			raw: l
		}));
		const matchedDeals = deals.filter((d) => (d.title || "").toLowerCase().includes(q) || (d.company || "").toLowerCase().includes(q)).slice(0, 4).map((d) => ({
			type: "deal",
			title: d.title,
			sub: `₹${d.value?.toLocaleString("en-IN") || 0} • ${d.company} (${d.stage})`,
			raw: d
		}));
		const matchedContacts = contacts.filter((c) => (c.name || "").toLowerCase().includes(q) || (c.company || "").toLowerCase().includes(q)).slice(0, 4).map((c) => ({
			type: "contact",
			title: c.name,
			sub: `${c.position || ""} @ ${c.company || ""}`,
			raw: c
		}));
		const matchedTasks = tasks.filter((t) => (t.title || "").toLowerCase().includes(q) || (t.relatedTo || "").toLowerCase().includes(q)).slice(0, 4).map((t) => ({
			type: "task",
			title: t.title,
			sub: `Due: ${t.dueDate || "N/A"} • ${t.priority} priority`,
			raw: t
		}));
		const matchedQuotes = quotes.filter((qt) => (qt.quoteNumber || "").toLowerCase().includes(q) || (qt.clientCompany || "").toLowerCase().includes(q)).slice(0, 4).map((qt) => ({
			type: "quote",
			title: qt.quoteNumber,
			sub: `${qt.clientCompany} • ₹${qt.grandTotal?.toLocaleString("en-IN") || 0}`,
			raw: qt
		}));
		return [
			...matchedLeads,
			...matchedDeals,
			...matchedContacts,
			...matchedTasks,
			...matchedQuotes
		];
	}, [
		query,
		leads,
		deals,
		contacts,
		tasks,
		quotes
	]);
	if (!isOpen) return null;
	const handleSelect = (item) => {
		if (item.type === "lead") {
			onSelectLead(item.raw.id);
			onNavigateTab("lead-details");
		} else if (item.type === "deal") onNavigateTab("deals");
		else if (item.type === "contact") onNavigateTab("contacts");
		else if (item.type === "task") onNavigateTab("tasks");
		else if (item.type === "quote") onNavigateTab("quotations");
		onClose();
	};
	const getItemIcon = (type) => {
		switch (type) {
			case "lead": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Users, {
				size: 16,
				style: { color: "#60a5fa" }
			});
			case "deal": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.DollarSign, {
				size: 16,
				style: { color: "#34d399" }
			});
			case "contact": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building, {
				size: 16,
				style: { color: "#c084fc" }
			});
			case "task": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckSquare, {
				size: 16,
				style: { color: "#fbbf24" }
			});
			case "quote": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, {
				size: 16,
				style: { color: "#f472b6" }
			});
			default: return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Search, { size: 16 });
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "modal-overlay",
		onClick: onClose,
		style: {
			position: "fixed",
			inset: 0,
			background: "rgba(0,0,0,0.75)",
			backdropFilter: "blur(10px)",
			zIndex: 2e3,
			display: "flex",
			alignItems: "flex-start",
			justifyContent: "center",
			paddingTop: "15vh"
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			onClick: (e) => e.stopPropagation(),
			style: {
				background: "#0b1329",
				border: "1px solid var(--border-focus)",
				borderRadius: "20px",
				width: "100%",
				maxWidth: "640px",
				boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.9)",
				overflow: "hidden"
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					alignItems: "center",
					gap: "12px",
					padding: "1.25rem 1.5rem",
					borderBottom: "1px solid var(--border)"
				},
				children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Search, {
					size: 22,
					style: { color: "var(--primary)" }
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "text",
					autoFocus: true,
					placeholder: "Type a command or search leads, deals, contacts, tasks, quotes...",
					value: query,
					onChange: (e) => setQuery(e.target.value),
					style: {
						width: "100%",
						background: "transparent",
						border: "none",
						outline: "none",
						color: "#fff",
						fontSize: "1.1rem"
					}
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
					style: {
						background: "rgba(255,255,255,0.08)",
						padding: "3px 8px",
						borderRadius: "6px",
						fontSize: "0.75rem",
						color: "#94a3b8"
					},
					children: "ESC"
				})
				]
			}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				style: {
					maxHeight: "420px",
					overflowY: "auto",
					padding: "0.75rem"
				},
				children: query.trim() === "" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						style: {
							fontSize: "0.75rem",
							textTransform: "uppercase",
							color: "#64748b",
							fontWeight: 700,
							padding: "0.5rem 0.75rem"
						},
						children: "Quick Navigation"
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: () => {
							onNavigateTab("leads");
							onClose();
						},
						style: {
							display: "flex",
							alignItems: "center",
							gap: "10px",
							padding: "0.75rem",
							borderRadius: "10px",
							cursor: "pointer",
							color: "#cbd5e1"
						},
						onMouseEnter: (e) => e.currentTarget.style.background = "rgba(255,255,255,0.05)",
						onMouseLeave: (e) => e.currentTarget.style.background = "transparent",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Users, {
							size: 18,
							style: { color: "#60a5fa" }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Jump to ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Leads Management" })] })]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: () => {
							onNavigateTab("deals");
							onClose();
						},
						style: {
							display: "flex",
							alignItems: "center",
							gap: "10px",
							padding: "0.75rem",
							borderRadius: "10px",
							cursor: "pointer",
							color: "#cbd5e1"
						},
						onMouseEnter: (e) => e.currentTarget.style.background = "rgba(255,255,255,0.05)",
						onMouseLeave: (e) => e.currentTarget.style.background = "transparent",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.DollarSign, {
							size: 18,
							style: { color: "#34d399" }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Jump to ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Deals & Sales Pipeline" })] })]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: () => {
							onNavigateTab("contacts");
							onClose();
						},
						style: {
							display: "flex",
							alignItems: "center",
							gap: "10px",
							padding: "0.75rem",
							borderRadius: "10px",
							cursor: "pointer",
							color: "#cbd5e1"
						},
						onMouseEnter: (e) => e.currentTarget.style.background = "rgba(255,255,255,0.05)",
						onMouseLeave: (e) => e.currentTarget.style.background = "transparent",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building, {
							size: 18,
							style: { color: "#c084fc" }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Jump to ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Contacts & Accounts" })] })]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: () => {
							onNavigateTab("tasks");
							onClose();
						},
						style: {
							display: "flex",
							alignItems: "center",
							gap: "10px",
							padding: "0.75rem",
							borderRadius: "10px",
							cursor: "pointer",
							color: "#cbd5e1"
						},
						onMouseEnter: (e) => e.currentTarget.style.background = "rgba(255,255,255,0.05)",
						onMouseLeave: (e) => e.currentTarget.style.background = "transparent",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckSquare, {
							size: 18,
							style: { color: "#fbbf24" }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Jump to ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Tasks & Activity Calendar" })] })]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: () => {
							onNavigateTab("quotations");
							onClose();
						},
						style: {
							display: "flex",
							alignItems: "center",
							gap: "10px",
							padding: "0.75rem",
							borderRadius: "10px",
							cursor: "pointer",
							color: "#cbd5e1"
						},
						onMouseEnter: (e) => e.currentTarget.style.background = "rgba(255,255,255,0.05)",
						onMouseLeave: (e) => e.currentTarget.style.background = "transparent",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, {
							size: 18,
							style: { color: "#f472b6" }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Jump to ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Quotations & Invoicing" })] })]
					})
					]
				}) : searchResults.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						padding: "2rem",
						textAlign: "center",
						color: "var(--text-muted)"
					},
					children: [
						"No matches found for \"",
						query,
						"\""
					]
				}) : searchResults.map((item, idx) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("div", {
					onClick: () => handleSelect(item),
					style: {
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						padding: "0.75rem 1rem",
						borderRadius: "10px",
						cursor: "pointer",
						transition: "background 0.15s"
					},
					onMouseEnter: (e) => e.currentTarget.style.background = "rgba(255,255,255,0.06)",
					onMouseLeave: (e) => e.currentTarget.style.background = "transparent",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: "12px"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							style: {
								background: "rgba(255,255,255,0.05)",
								padding: "6px",
								borderRadius: "8px"
							},
							children: getItemIcon(item.type)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									color: "#fff",
									fontWeight: 600,
									fontSize: "0.95rem"
								},
								children: item.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									color: "var(--text-muted)",
									fontSize: "0.78rem"
								},
								children: item.sub
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowRight, {
						size: 16,
						style: { color: "var(--text-muted)" }
					})]
				}, idx))
			}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					padding: "0.75rem 1.5rem",
					background: "rgba(15, 23, 42, 0.9)",
					borderTop: "1px solid var(--border)",
					display: "flex",
					justifyContent: "space-between",
					fontSize: "0.75rem",
					color: "#64748b"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Search CRM records instantly" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					children: [
						"Press ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Cmd+K" }),
						" or ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Ctrl+K" }),
						" to toggle"
					]
				})]
			})
			]
		})
	});
}
//#endregion
//#region src/components/WhatsAppTemplatesModal.jsx
function WhatsAppTemplatesModal({ isOpen, onClose, templates = [], onSaveTemplate, onDeleteTemplate, onSendWhatsApp, targetContact = null, companyName = "LeadPro" }) {
	const [copiedId, setCopiedId] = (0, import_react.useState)(null);
	const [selectedTemplate, setSelectedTemplate] = (0, import_react.useState)(templates[0] || null);
	const [customPhone, setCustomPhone] = (0, import_react.useState)(targetContact?.phone || "");
	const [customText, setCustomText] = (0, import_react.useState)("");
	const [isAdding, setIsAdding] = (0, import_react.useState)(false);
	const [newTitle, setNewTitle] = (0, import_react.useState)("");
	const [newText, setNewText] = (0, import_react.useState)("");
	import_react.useEffect(() => {
		if (targetContact?.phone) setCustomPhone(targetContact.phone);
	}, [targetContact]);
	import_react.useEffect(() => {
		if (selectedTemplate) setCustomText(selectedTemplate.text.replace(/{{name}}/g, targetContact?.name || "Customer").replace(/{{companyName}}/g, companyName).replace(/{{company}}/g, targetContact?.company || "Your Company").replace(/{{quoteNumber}}/g, "LP-QT-2026-001"));
	}, [
		selectedTemplate,
		targetContact,
		companyName
	]);
	if (!isOpen) return null;
	const handleCopy = (id, text) => {
		navigator.clipboard.writeText(text);
		setCopiedId(id);
		setTimeout(() => setCopiedId(null), 2e3);
	};
	const handleSend = () => {
		if (!customPhone) {
			alert("Please provide a valid phone number with country code (e.g. +91...)");
			return;
		}
		if (onSendWhatsApp) onSendWhatsApp(customPhone, targetContact?.name || "Customer", customText);
		else {
			const cleanPhone = customPhone.replace(/[^0-9]/g, "");
			window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(customText)}`, "_blank");
		}
		onClose();
	};
	const handleAddTemplate = (e) => {
		e.preventDefault();
		if (!newTitle || !newText) return;
		const newTpl = {
			id: `wa-${Date.now()}`,
			title: newTitle,
			category: "Custom",
			text: newText
		};
		onSaveTemplate(newTpl);
		setSelectedTemplate(newTpl);
		setIsAdding(false);
		setNewTitle("");
		setNewText("");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "modal-overlay",
		style: {
			position: "fixed",
			inset: 0,
			background: "rgba(0,0,0,0.75)",
			backdropFilter: "blur(8px)",
			zIndex: 1100,
			display: "flex",
			alignItems: "center",
			justifyContent: "center",
			padding: "1.5rem"
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: {
				background: "#0b1329",
				border: "1px solid var(--border)",
				borderRadius: "20px",
				width: "100%",
				maxWidth: "820px",
				maxHeight: "90vh",
				overflowY: "auto",
				padding: "2rem",
				boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.8)"
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					justifyContent: "space-between",
					alignItems: "center",
					marginBottom: "1.5rem",
					borderBottom: "1px solid var(--border)",
					paddingBottom: "1rem"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						alignItems: "center",
						gap: "10px"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						style: {
							background: "rgba(34, 197, 94, 0.2)",
							color: "#4ade80",
							padding: "8px",
							borderRadius: "10px"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 24 })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							style: {
								fontSize: "1.25rem",
								fontWeight: 700,
								color: "#fff",
								margin: 0
							},
							children: "WhatsApp Business Quick Reply Templates"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							style: {
								color: "var(--text-muted)",
								fontSize: "0.82rem",
								margin: 0
							},
							children: "Select pre-approved Malayalam & English sales message templates"
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: onClose,
					style: {
						background: "transparent",
						border: "none",
						color: "var(--text-muted)",
						cursor: "pointer",
						fontSize: "1.25rem"
					},
					children: "✕"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					display: "grid",
					gridTemplateColumns: "1fr 1.3fr",
					gap: "1.5rem"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "0.75rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							style: {
								fontSize: "0.8rem",
								textTransform: "uppercase",
								color: "#94a3b8",
								fontWeight: 700
							},
							children: "Saved Templates"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setIsAdding(!isAdding),
							style: {
								background: "rgba(59, 130, 246, 0.15)",
								border: "1px solid rgba(59, 130, 246, 0.3)",
								color: "#60a5fa",
								fontSize: "0.75rem",
								padding: "3px 8px",
								borderRadius: "6px",
								cursor: "pointer",
								display: "flex",
								alignItems: "center",
								gap: "4px"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 13 }), " Add"]
						})]
					}),
						isAdding && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleAddTemplate,
							style: {
								background: "rgba(15, 23, 42, 0.7)",
								padding: "0.85rem",
								borderRadius: "10px",
								border: "1px solid var(--border)",
								marginBottom: "0.75rem",
								display: "flex",
								flexDirection: "column",
								gap: "8px"
							},
							children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								placeholder: "Template Title...",
								value: newTitle,
								onChange: (e) => setNewTitle(e.target.value),
								style: {
									padding: "6px 10px",
									background: "rgba(0,0,0,0.4)",
									border: "1px solid var(--border)",
									borderRadius: "6px",
									color: "#fff",
									fontSize: "0.85rem"
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: "3",
								placeholder: "Message body with {{name}}, {{company}}...",
								value: newText,
								onChange: (e) => setNewText(e.target.value),
								style: {
									padding: "6px 10px",
									background: "rgba(0,0,0,0.4)",
									border: "1px solid var(--border)",
									borderRadius: "6px",
									color: "#fff",
									fontSize: "0.85rem"
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									gap: "6px",
									justifyContent: "flex-end"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setIsAdding(false),
									style: {
										background: "transparent",
										border: "none",
										color: "#94a3b8",
										fontSize: "0.8rem",
										cursor: "pointer"
									},
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									style: {
										background: "var(--primary)",
										color: "#fff",
										border: "none",
										padding: "4px 10px",
										borderRadius: "6px",
										fontSize: "0.8rem",
										cursor: "pointer"
									},
									children: "Save"
								})]
							})
							]
						}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							style: {
								display: "flex",
								flexDirection: "column",
								gap: "8px",
								maxHeight: "420px",
								overflowY: "auto"
							},
							children: templates.map((tpl) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("div", {
								onClick: () => setSelectedTemplate(tpl),
								style: {
									padding: "0.75rem",
									borderRadius: "10px",
									border: selectedTemplate?.id === tpl.id ? "1px solid #4ade80" : "1px solid var(--border)",
									background: selectedTemplate?.id === tpl.id ? "rgba(34, 197, 94, 0.1)" : "rgba(15, 23, 42, 0.5)",
									cursor: "pointer",
									transition: "all 0.15s"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										justifyContent: "space-between",
										alignItems: "center",
										marginBottom: "3px"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										style: {
											fontWeight: 600,
											fontSize: "0.88rem",
											color: selectedTemplate?.id === tpl.id ? "#4ade80" : "#fff"
										},
										children: tpl.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										style: {
											fontSize: "0.7rem",
											color: "#94a3b8",
											background: "rgba(255,255,255,0.06)",
											padding: "2px 6px",
											borderRadius: "6px"
										},
										children: tpl.category
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									style: {
										fontSize: "0.78rem",
										color: "var(--text-muted)",
										margin: 0,
										overflow: "hidden",
										textOverflow: "ellipsis",
										whiteSpace: "nowrap"
									},
									children: tpl.text
								})]
							}, tpl.id))
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						flexDirection: "column",
						gap: "1rem"
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							style: {
								display: "block",
								fontSize: "0.82rem",
								color: "var(--text-muted)",
								marginBottom: "5px"
							},
							children: "Recipient Phone Number"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							placeholder: "+919847...",
							value: customPhone,
							onChange: (e) => setCustomPhone(e.target.value),
							style: {
								width: "100%",
								padding: "0.75rem 1rem",
								background: "rgba(15, 23, 42, 0.8)",
								border: "1px solid var(--border)",
								borderRadius: "10px",
								color: "#fff"
							}
						})]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							flex: 1,
							display: "flex",
							flexDirection: "column"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "space-between",
								alignItems: "center",
								marginBottom: "5px"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									fontSize: "0.82rem",
									color: "var(--text-muted)"
								},
								children: "Personalized Message Body"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => handleCopy("active", customText),
								style: {
									background: "transparent",
									border: "none",
									color: copiedId === "active" ? "#4ade80" : "#60a5fa",
									cursor: "pointer",
									fontSize: "0.75rem",
									display: "flex",
									alignItems: "center",
									gap: "4px"
								},
								children: [
									copiedId === "active" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Check, { size: 14 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Copy, { size: 14 }),
									" ",
									copiedId === "active" ? "Copied!" : "Copy Text"
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: "8",
							value: customText,
							onChange: (e) => setCustomText(e.target.value),
							style: {
								width: "100%",
								flex: 1,
								padding: "0.85rem",
								background: "rgba(15, 23, 42, 0.8)",
								border: "1px solid var(--border)",
								borderRadius: "10px",
								color: "#fff",
								lineHeight: 1.5,
								fontSize: "0.9rem"
							}
						})]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "flex-end",
							gap: "10px",
							borderTop: "1px solid var(--border)",
							paddingTop: "1rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: onClose,
							className: "btn btn-secondary",
							style: {
								padding: "0.75rem 1.25rem",
								borderRadius: "10px"
							},
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: handleSend,
							style: {
								background: "#16a34a",
								color: "#fff",
								border: "none",
								padding: "0.75rem 1.5rem",
								borderRadius: "10px",
								fontWeight: 600,
								display: "flex",
								alignItems: "center",
								gap: "6px",
								cursor: "pointer"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Send, { size: 16 }), " Send via WhatsApp"]
						})]
					})
					]
				})]
			})]
		})
	});
}
//#endregion
//#region src/data/crmDefaults.js
var INITIAL_DEALS = [
	{
		id: "deal-1",
		title: "Enterprise ERP Suite Rollout",
		company: "Malabar Tech Solutions",
		contactName: "Rahul Menon",
		contactPhone: "+919847012345",
		contactEmail: "rahul@malabartech.in",
		value: 35e4,
		stage: "proposal",
		probability: 70,
		expectedClose: "2026-10-15",
		priority: "high",
		notes: "Requested customized GST invoicing and multi-branch inventory.",
		createdAt: "2026-09-01T10:00:00.000Z"
	},
	{
		id: "deal-2",
		title: "Cloud Hosting & Security Annual Contract",
		company: "Apex Logistics Kochi",
		contactName: "Anas K.P.",
		contactPhone: "+919745123890",
		contactEmail: "anas@apexlogistics.com",
		value: 12e4,
		stage: "negotiation",
		probability: 85,
		expectedClose: "2026-09-28",
		priority: "high",
		notes: "Discussing 10% discount on 2-year upfront commitment.",
		createdAt: "2026-09-04T12:30:00.000Z"
	},
	{
		id: "deal-3",
		title: "Custom eCommerce Portal & Mobile App",
		company: "Green Leaf Organic Store",
		contactName: "Divya Nair",
		contactPhone: "+919946554321",
		contactEmail: "divya@greenleaforganics.com",
		value: 22e4,
		stage: "won",
		probability: 100,
		expectedClose: "2026-09-12",
		priority: "medium",
		notes: "Advance 50% paid. Project kick-off scheduled.",
		createdAt: "2026-08-20T09:15:00.000Z"
	},
	{
		id: "deal-4",
		title: "CRM Software Migration & Training",
		company: "Skyline Architects Calicut",
		contactName: "Sujith Kumar",
		contactPhone: "+919447889900",
		contactEmail: "sujith@skylinearch.org",
		value: 85e3,
		stage: "needs_analysis",
		probability: 50,
		expectedClose: "2026-10-05",
		priority: "medium",
		notes: "Client evaluating user seats and WhatsApp broadcast permissions.",
		createdAt: "2026-09-08T15:45:00.000Z"
	},
	{
		id: "deal-5",
		title: "Digital Marketing & Lead Gen Retainer",
		company: "Horizon Auto Spares",
		contactName: "Faisal Mohammed",
		contactPhone: "+919567112233",
		contactEmail: "faisal@horizonauto.in",
		value: 45e3,
		stage: "qualification",
		probability: 30,
		expectedClose: "2026-10-20",
		priority: "low",
		notes: "Lead from Instagram Ad. Follow up after budget meeting next Tuesday.",
		createdAt: "2026-09-10T11:20:00.000Z"
	}
];
var INITIAL_CONTACTS = [
	{
		id: "contact-1",
		name: "Rahul Menon",
		company: "Malabar Tech Solutions",
		position: "Chief Operations Officer",
		email: "rahul@malabartech.in",
		phone: "+919847012345",
		location: "Kozhikode, Kerala",
		tags: [
			"Key Account",
			"Decision Maker",
			"Tech"
		],
		status: "Customer",
		totalDeals: 1,
		lifetimeValue: 35e4,
		createdAt: "2026-09-01T10:00:00.000Z"
	},
	{
		id: "contact-2",
		name: "Anas K.P.",
		company: "Apex Logistics Kochi",
		position: "Managing Director",
		email: "anas@apexlogistics.com",
		phone: "+919745123890",
		location: "Kochi, Kerala",
		tags: [
			"VIP",
			"Logistics",
			"Renewal"
		],
		status: "Prospect",
		totalDeals: 1,
		lifetimeValue: 12e4,
		createdAt: "2026-09-04T12:30:00.000Z"
	},
	{
		id: "contact-3",
		name: "Divya Nair",
		company: "Green Leaf Organic Store",
		position: "Founder & CEO",
		email: "divya@greenleaforganics.com",
		phone: "+919946554321",
		location: "Trivandrum, Kerala",
		tags: ["Retail", "Active Client"],
		status: "Customer",
		totalDeals: 1,
		lifetimeValue: 22e4,
		createdAt: "2026-08-20T09:15:00.000Z"
	},
	{
		id: "contact-4",
		name: "Sujith Kumar",
		company: "Skyline Architects Calicut",
		position: "Principal Architect",
		email: "sujith@skylinearch.org",
		phone: "+919447889900",
		location: "Calicut, Kerala",
		tags: ["Architecture", "Warm"],
		status: "Lead",
		totalDeals: 1,
		lifetimeValue: 85e3,
		createdAt: "2026-09-08T15:45:00.000Z"
	}
];
var INITIAL_TASKS = [
	{
		id: "task-1",
		title: "Send Revised Commercial Proposal",
		description: "Update discount terms to 10% and add SLA guarantee clause for Anas.",
		relatedTo: "Apex Logistics Kochi",
		relatedType: "Deal",
		dueDate: "2026-09-18",
		priority: "Urgent",
		status: "Pending",
		assignedTo: "Sales Lead",
		type: "Proposal",
		completedAt: null
	},
	{
		id: "task-2",
		title: "Schedule Technical Demo Call",
		description: "Demo multi-branch sync feature to Rahul and tech lead.",
		relatedTo: "Malabar Tech Solutions",
		relatedType: "Deal",
		dueDate: "2026-09-19",
		priority: "High",
		status: "Pending",
		assignedTo: "Sales Engineer",
		type: "Call",
		completedAt: null
	},
	{
		id: "task-3",
		title: "Quarterly Check-in & Review Call",
		description: "Verify app launch progress and collect testimonial.",
		relatedTo: "Green Leaf Organic Store",
		relatedType: "Contact",
		dueDate: "2026-09-22",
		priority: "Medium",
		status: "Pending",
		assignedTo: "Account Manager",
		type: "Meeting",
		completedAt: null
	},
	{
		id: "task-4",
		title: "Send WhatsApp brochure to Skyline Architects",
		description: "Share modern project portfolio and price sheet.",
		relatedTo: "Skyline Architects Calicut",
		relatedType: "Lead",
		dueDate: "2026-09-16",
		priority: "Low",
		status: "Completed",
		assignedTo: "Sales Rep",
		type: "Follow-up",
		completedAt: "2026-09-16T14:20:00.000Z"
	}
];
var INITIAL_QUOTES = [{
	id: "quote-101",
	quoteNumber: "LP-QT-2026-001",
	clientName: "Rahul Menon",
	clientCompany: "Malabar Tech Solutions",
	clientEmail: "rahul@malabartech.in",
	clientPhone: "+919847012345",
	issueDate: "2026-09-10",
	validUntil: "2026-10-10",
	status: "Sent",
	currency: "INR",
	items: [
		{
			id: "item-1",
			description: "Enterprise LeadPro CRM License (15 Users)",
			qty: 1,
			rate: 18e4,
			total: 18e4
		},
		{
			id: "item-2",
			description: "WhatsApp Business API Gateway Setup & Automation",
			qty: 1,
			rate: 45e3,
			total: 45e3
		},
		{
			id: "item-3",
			description: "Custom Domain Hosting, SSL & Backup Server (1 Year)",
			qty: 1,
			rate: 35e3,
			total: 35e3
		},
		{
			id: "item-4",
			description: "Onsite Staff Training & Data Migration",
			qty: 2,
			rate: 2e4,
			total: 4e4
		}
	],
	subtotal: 3e5,
	taxRate: 18,
	taxAmount: 54e3,
	discountRate: 5,
	discountAmount: 15e3,
	grandTotal: 339e3,
	notes: "Payment terms: 50% advance upon PO signoff, 50% upon successful deployment and UAT signoff.",
	createdAt: "2026-09-10T11:00:00.000Z"
}, {
	id: "quote-102",
	quoteNumber: "LP-QT-2026-002",
	clientName: "Anas K.P.",
	clientCompany: "Apex Logistics Kochi",
	clientEmail: "anas@apexlogistics.com",
	clientPhone: "+919745123890",
	issueDate: "2026-09-14",
	validUntil: "2026-10-14",
	status: "Draft",
	currency: "INR",
	items: [{
		id: "item-1",
		description: "Dedicated Cloud Server VPS (32GB RAM, NVMe Storage)",
		qty: 1,
		rate: 85e3,
		total: 85e3
	}, {
		id: "item-2",
		description: "24/7 Managed Server Support & Uptime Monitoring",
		qty: 1,
		rate: 35e3,
		total: 35e3
	}],
	subtotal: 12e4,
	taxRate: 18,
	taxAmount: 21600,
	discountRate: 10,
	discountAmount: 12e3,
	grandTotal: 129600,
	notes: "Includes free migration of current database and 99.9% uptime guarantee SLA.",
	createdAt: "2026-09-14T09:30:00.000Z"
}];
var INITIAL_AUTOMATIONS = [
	{
		id: "auto-1",
		name: "Auto-Create Urgent Task for Very Hot Leads",
		description: "When lead score reaches >= 70 or tagged \"Very Hot Lead\", automatically create an urgent follow-up task.",
		trigger: "lead_score_high",
		action: "create_urgent_task",
		isActive: true,
		executionCount: 14,
		lastRun: "2026-09-17T18:40:00.000Z"
	},
	{
		id: "auto-2",
		name: "Automatic Deal Pipeline Sync",
		description: "When a lead status changes to \"Closed\", automatically convert or mark the associated Deal as Closed Won.",
		trigger: "lead_status_closed",
		action: "mark_deal_won",
		isActive: true,
		executionCount: 8,
		lastRun: "2026-09-12T14:10:00.000Z"
	},
	{
		id: "auto-3",
		name: "Quote Expiry Follow-up Alert",
		description: "Send follow-up reminder 3 days before quote validity expires.",
		trigger: "quote_expiring_soon",
		action: "notify_sales_rep",
		isActive: true,
		executionCount: 5,
		lastRun: "2026-09-16T11:00:00.000Z"
	},
	{
		id: "auto-4",
		name: "Auto-Assign High Value Leads to Senior Rep",
		description: "If estimated deal value exceeds ₹1,00,000, tag as Key Account VIP.",
		trigger: "high_value_deal",
		action: "tag_vip_account",
		isActive: true,
		executionCount: 19,
		lastRun: "2026-09-15T16:25:00.000Z"
	}
];
var WHATSAPP_TEMPLATES = [
	{
		id: "wa-1",
		title: "First Touch / Intro (English)",
		category: "Introduction",
		text: "Hello {{name}}! Thank you for contacting {{companyName}}. We received your inquiry regarding our services. Could you please share a convenient time for a quick 5-minute call today to discuss your requirements?"
	},
	{
		id: "wa-2",
		title: "First Touch (Malayalam)",
		category: "Introduction",
		text: "നമസ്കാരം {{name}}! {{companyName}}-ലേക്ക് ബന്ധപ്പെട്ടതിന് നന്ദി. താങ്കളുടെ ആവശ്യങ്ങളെക്കുറിച്ച് സംസാരിക്കാൻ ഇന്ന് താങ്കൾക്ക് സൗകര്യപ്രദമായ ഒരു സമയം അറിയിക്കാമോ? ഞങ്ങളുടെ പ്രതിനിധി ഉടൻ വിളിക്കുന്നതായിരിക്കും."
	},
	{
		id: "wa-3",
		title: "Quotation Follow-Up",
		category: "Sales",
		text: "Hi {{name}}, hope you had a chance to review the quotation {{quoteNumber}} we shared. Please let us know if you need any adjustments or clarifications on the pricing and deliverables!"
	},
	{
		id: "wa-4",
		title: "Special Commercial Discount Offer",
		category: "Closing",
		text: "Hello {{name}}, we have an exclusive executive discount for {{company}} if confirmed before this Friday. We can offer an additional special benefit on your project setup. Would you like to review the updated proposal?"
	},
	{
		id: "wa-5",
		title: "Payment / Advance Reminder",
		category: "Billing",
		text: "Dear {{name}}, this is a friendly reminder regarding the initial advance payment for project kick-off. Please let us know once the transfer is done so our team can initiate immediate onboarding."
	}
];
//#endregion
//#region src/App.jsx
var isElectron = typeof window !== "undefined" && window.navigator && window.navigator.userAgent.indexOf("Electron") !== -1;
var ipcRenderer = null;
if (isElectron) try {
	ipcRenderer = window.require("electron").ipcRenderer;
} catch (e) {
	console.error("Failed to load ipcRenderer inside React app:", e);
}
var FOLLOW_UP_STAGE_META = {
	1: { day: 0, activity: "Follow-up 1", action: "Today (Day 0)" },
	2: { day: 1, activity: "Follow-up 2", action: "Reminder (Day 1)" },
	3: { day: 3, activity: "Follow-up 3", action: "Alert (Day 3)" },
	4: { day: 5, activity: "Follow-up 4", action: "Alert (Day 5)" },
	5: { day: 7, activity: "Follow-up 5", action: "High priority (Day 7)" },
	6: { day: 10, activity: "Follow-up 6", action: "Alert (Day 10)" },
	7: { day: 14, activity: "Final Follow-up", action: "Critical alert (Day 14)" }
};
var FOLLOW_UP_RULES = {
	5: {
		label: "Very Hot Lead",
		intervals: [
			0,
			1,
			3,
			5,
			7,
			10,
			14
		],
		conditions: "Quote asked, Budget ready, Decision maker, 7 days-nullil purchase chance"
	},
	4: {
		label: "Hot Lead",
		intervals: [
			0,
			1,
			3,
			5,
			7,
			10,
			14
		],
		conditions: "Interest und, Budget discuss cheythu, Timeline 1 month-nullil"
	},
	3: {
		label: "Warm Lead",
		intervals: [
			0,
			1,
			3,
			5,
			7,
			10,
			14
		],
		conditions: "Information mathram chodichu, Future plan und"
	},
	2: {
		label: "Cold Lead",
		intervals: [
			0,
			1,
			3,
			5,
			7,
			10,
			14
		],
		conditions: "Reply slow, Budget unclear"
	},
	1: {
		label: "Very Cold Lead",
		intervals: [
			0,
			1,
			3,
			5,
			7,
			10,
			14
		],
		conditions: "No response, Not interested now"
	}
};
var POSITIVE_RULES = [
	{
		id: "first_call",
		label: "First Call Answered",
		value: 10
	},
	{
		id: "price_asked",
		label: "Quote Asked",
		value: 10
	},
	{
		id: "delivery_time",
		label: "Delivery Time Asked",
		value: 15
	},
	{
		id: "location_shared",
		label: "Location Shared",
		value: 10
	},
	{
		id: "whatsapp_reply",
		label: "WhatsApp Reply",
		value: 10
	},
	{
		id: "intent_confirmed",
		label: "Order Intent Confirmed",
		value: 25
	},
	{
		id: "need_today_tomorrow",
		label: "Need Product Today/Tomorrow",
		value: 25
	},
	{
		id: "need_this_week",
		label: "Need This Week",
		value: 15
	}
];
var NEGATIVE_RULES = [
	{
		id: "first_call_not_answered",
		label: "First Call Not Answered",
		value: -5
	},
	{
		id: "whatsapp_seen_no_reply",
		label: "WhatsApp Seen No Reply",
		value: -5
	},
	{
		id: "no_response_3_days",
		label: "No Response For 3 Days",
		value: -10
	},
	{
		id: "no_response_7_days",
		label: "No Response For 7 Days",
		value: -20
	},
	{
		id: "wrong_number",
		label: "Wrong Number",
		value: -50
	},
	{
		id: "not_interested",
		label: "Not Interested",
		value: -50
	},
	{
		id: "fake_lead",
		label: "Fake Lead",
		value: -100
	},
	{
		id: "outside_area",
		label: "Outside Service Area",
		value: -20
	},
	{
		id: "purchased_competitor",
		label: "Purchased From Competitor",
		value: -30
	},
	{
		id: "budget_not_available",
		label: "Budget Not Available",
		value: -15
	}
];
var SOURCES = [
	"Google",
	"WhatsApp",
	"Instagram",
	"Facebook",
	"Referral",
	"Other"
];
var calculateScoreFromActions = (actions = []) => {
	let score = 0;
	actions.forEach((actionId) => {
		const pos = POSITIVE_RULES.find((r) => r.id === actionId);
		if (pos) score += pos.value;
		const neg = NEGATIVE_RULES.find((r) => r.id === actionId);
		if (neg) score += neg.value;
	});
	return Math.max(0, Math.min(100, score));
};
var getCategoryFromScore = (score) => {
	if (score >= 90) return {
		label: "Very Hot Lead",
		rating: 5,
		color: "#b91c1c"
	};
	if (score >= 70) return {
		label: "Hot Lead",
		rating: 4,
		color: "#c2410c"
	};
	if (score >= 40) return {
		label: "Warm Lead",
		rating: 3,
		color: "#a16207"
	};
	if (score >= 20) return {
		label: "Cold Lead",
		rating: 2,
		color: "#1d4ed8"
	};
	return {
		label: "Very Cold Lead",
		rating: 1,
		color: "#475569"
	};
};
var STATUSES = [
	{
		value: "New",
		color: "new"
	},
	{
		value: "Contacted",
		color: "contacted"
	},
	{
		value: "In Progress",
		color: "progress"
	},
	{
		value: "Requirement Received",
		color: "quote-received"
	},
	{
		value: "Quote Sended",
		color: "quote-sent"
	},
	{
		value: "Quote Revised",
		color: "quote-revised"
	},
	{
		value: "Closed",
		color: "closed"
	},
	{
		value: "Dead Lead",
		color: "dead"
	},
	{
		value: "Fake Lead",
		color: "fake"
	}
];
var SILENT_WAV_BASE64 = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAAA";
var SILENT_MP3_BASE64 = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU2LjM2LjEwMAAAAAAAAAAAAAAA//OEAAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAEAAABIADAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV6urq6urq6urq6urq6urq6urq6urq6urq6v////////////////////////////////8AAAAATGF2YzU2LjQxAAAAAAAAAAAAAAAAJAAAAAAAAAAAASDs90hvAAAAAAAAAAAAAAAAAAAA//MUZAAAAAGkAAAAAAAAA0gAAAAATEFN//MUZAMAAAGkAAAAAAAAA0gAAAAARTMu//MUZAYAAAGkAAAAAAAAA0gAAAAAOTku//MUZAkAAAGkAAAAAAAAA0gAAAAANVVV";
var getSilentFallbackForFile = (fileName = "") => {
	if (fileName.split(".").pop().toLowerCase() === "wav") return SILENT_WAV_BASE64;
	return SILENT_MP3_BASE64;
};
function App({ currentUser, allUsers = [], savedEstimations = [], onOpenEstimationByPhone, onLogout } = {}) {
	const findEstByPhone = (phone) => {
		const cleanD = (v) => String(v || "").replace(/\D/g, "").slice(-10);
		const t = cleanD(phone);
		if (t.length < 10) return null;
		return savedEstimations.find((e) => cleanD(e.phone) === t) || null;
	};
	const isCrmAdmin = (currentUser?.role || "").toLowerCase() === "admin";
	const [adminStaffFilter, setAdminStaffFilter] = (0, import_react.useState)("ALL");
	const [staffPickerOpen, setStaffPickerOpen] = (0, import_react.useState)(false);
	const [staffSearchQuery, setStaffSearchQuery] = (0, import_react.useState)("");
	const [crmLeadAlerts, setCrmLeadAlerts] = (0, import_react.useState)(() => {
		try {
			const raw = localStorage.getItem("NSDW_CRM_LEAD_ALERTS_V1");
			const parsed = raw ? JSON.parse(raw) : [];
			return Array.isArray(parsed) ? parsed : [];
		} catch {
			return [];
		}
	});
	const myUnreadLeadAlerts = crmLeadAlerts.filter(
		(a) => !a.read && currentUser?.id && a.recipientUserId === currentUser.id
	);
	(0, import_react.useEffect)(() => {
		if (myUnreadLeadAlerts.length > 0) {
			playNotificationChime();
		}
	}, [currentUser?.id, myUnreadLeadAlerts.length]);
	const handleDismissLeadAlerts = () => {
		const next = crmLeadAlerts.map((a) =>
			a.recipientUserId === currentUser?.id ? { ...a, read: true } : a
		);
		setCrmLeadAlerts(next);
		try {
			localStorage.setItem("NSDW_CRM_LEAD_ALERTS_V1", JSON.stringify(next));
		} catch {}
	};
	const canAccessCrmRecord = (rec) => {
		if (!rec) return false;
		if (isCrmAdmin) {
			if (adminStaffFilter === "ALL") return true;
			return (rec.owner_id || "") === adminStaffFilter;
		}
		return Boolean(currentUser?.id) && (rec.owner_id || "") === currentUser.id;
	};
	const [leads, setLeads] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leads");
		return saved && JSON.parse(saved).length > 0 ? JSON.parse(saved) : DEFAULT_RECENT_LEADS;
	});
	const [isModalOpen, setIsModalOpen] = (0, import_react.useState)(false);
	const [editingId, setEditingId] = (0, import_react.useState)(null);
	const [activeTab, setActiveTab] = (0, import_react.useState)("dashboard");
	const [mobileMenuOpen, setMobileMenuOpen] = (0, import_react.useState)(false);
	const [selectedLeadId, setSelectedLeadId] = (0, import_react.useState)(null);
	const [deals, setDeals] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leadpro_deals");
		return saved ? JSON.parse(saved) : INITIAL_DEALS;
	});
	const [contacts, setContacts] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leadpro_contacts");
		return saved ? JSON.parse(saved) : INITIAL_CONTACTS;
	});
	const [tasks, setTasks] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leadpro_tasks");
		return saved ? JSON.parse(saved) : INITIAL_TASKS;
	});
	const [quotes, setQuotes] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leadpro_quotes");
		return saved ? JSON.parse(saved) : INITIAL_QUOTES;
	});
	const [automations, setAutomations] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leadpro_automations");
		return saved ? JSON.parse(saved) : INITIAL_AUTOMATIONS;
	});
	const [whatsappTemplates, setWhatsappTemplates] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leadpro_wa_templates");
		return saved ? JSON.parse(saved) : WHATSAPP_TEMPLATES;
	});
	const [isCommandBarOpen, setIsCommandBarOpen] = (0, import_react.useState)(false);
	const [isWATemplatesOpen, setIsWATemplatesOpen] = (0, import_react.useState)(false);
	const [waTargetContact, setWaTargetContact] = (0, import_react.useState)(null);
	const [isDealModalOpen, setIsDealModalOpen] = (0, import_react.useState)(false);
	const [isContactModalOpen, setIsContactModalOpen] = (0, import_react.useState)(false);
	const [isTaskModalOpen, setIsTaskModalOpen] = (0, import_react.useState)(false);
	const [isQuoteModalOpen, setIsQuoteModalOpen] = (0, import_react.useState)(false);
	const [isAutoModalOpen, setIsAutoModalOpen] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_deals", JSON.stringify(deals));
	}, [deals]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_contacts", JSON.stringify(contacts));
	}, [contacts]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_tasks", JSON.stringify(tasks));
	}, [tasks]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_quotes", JSON.stringify(quotes));
	}, [quotes]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_automations", JSON.stringify(automations));
	}, [automations]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_wa_templates", JSON.stringify(whatsappTemplates));
	}, [whatsappTemplates]);
	const handleSaveDeal = (deal) => {
		const stamped = {
			...deal,
			owner_id: deal.owner_id || currentUser?.id || "user-admin-1",
			owner_name: deal.owner_name || currentUser?.name || "Owner / Admin"
		};
		setDeals((prev) => {
			const idx = prev.findIndex((d) => d.id === stamped.id);
			if (idx >= 0) {
				const next = [...prev];
				next[idx] = stamped;
				return next;
			}
			return [stamped, ...prev];
		});
	};
	const handleDeleteDeal = (id) => {
		if (window.confirm("Are you sure you want to delete this deal?")) setDeals((prev) => prev.filter((d) => d.id !== id));
	};
	const handleMoveDealStage = (id, newStage) => {
		setDeals((prev) => prev.map((d) => d.id === id ? {
			...d,
			stage: newStage
		} : d));
	};
	const handleCreateQuoteFromDeal = (deal) => {
		setActiveTab("quotations");
		setIsQuoteModalOpen(true);
	};
	const handleSaveContact = (contact) => {
		const stamped = {
			...contact,
			owner_id: contact.owner_id || currentUser?.id || "user-admin-1",
			owner_name: contact.owner_name || currentUser?.name || "Owner / Admin"
		};
		setContacts((prev) => {
			const idx = prev.findIndex((c) => c.id === stamped.id);
			if (idx >= 0) {
				const next = [...prev];
				next[idx] = stamped;
				return next;
			}
			return [stamped, ...prev];
		});
	};
	const handleDeleteContact = (id) => {
		if (window.confirm("Delete this contact?")) setContacts((prev) => prev.filter((c) => c.id !== id));
	};
	const handleCreateDealFromContact = (contact) => {
		setActiveTab("deals");
		setIsDealModalOpen(true);
	};
	const handleOpenWhatsAppTemplateForContact = (phone, name = "", initialText = "") => {
		setWaTargetContact({
			phone,
			name,
			initialText
		});
		setIsWATemplatesOpen(true);
	};
	const handleSaveTask = (task) => {
		const stamped = {
			...task,
			owner_id: task.owner_id || currentUser?.id || "user-admin-1",
			owner_name: task.owner_name || currentUser?.name || "Owner / Admin"
		};
		setTasks((prev) => {
			const idx = prev.findIndex((t) => t.id === stamped.id);
			if (idx >= 0) {
				const next = [...prev];
				next[idx] = stamped;
				return next;
			}
			return [stamped, ...prev];
		});
	};
	const handleDeleteTask = (id) => {
		setTasks((prev) => prev.filter((t) => t.id !== id));
	};
	const handleToggleTask = (id) => {
		setTasks((prev) => prev.map((t) => {
			if (t.id === id) {
				const isDone = t.status === "Completed";
				return {
					...t,
					status: isDone ? "Pending" : "Completed",
					completedAt: isDone ? null : (/* @__PURE__ */ new Date()).toISOString()
				};
			}
			return t;
		}));
	};
	const handleSaveQuote = (quote) => {
		const stamped = {
			...quote,
			owner_id: quote.owner_id || currentUser?.id || "user-admin-1",
			owner_name: quote.owner_name || currentUser?.name || "Owner / Admin"
		};
		setQuotes((prev) => {
			const idx = prev.findIndex((q) => q.id === stamped.id);
			if (idx >= 0) {
				const next = [...prev];
				next[idx] = stamped;
				return next;
			}
			return [stamped, ...prev];
		});
	};
	const handleDeleteQuote = (id) => {
		if (window.confirm("Delete this quotation?")) setQuotes((prev) => prev.filter((q) => q.id !== id));
	};
	const handleToggleAutomation = (id) => {
		setAutomations((prev) => prev.map((a) => a.id === id ? {
			...a,
			isActive: !a.isActive
		} : a));
	};
	const handleRunAutomation = (id) => {
		const rule = automations.find((a) => a.id === id);
		if (!rule) return;
		if (rule.action === "create_urgent_task") {
			const newTask = {
				id: `task-auto-${Date.now()}`,
				title: `Automated Task: ${rule.name}`,
				description: "Auto-scheduled priority follow-up with hot opportunity.",
				relatedTo: "High Priority Client",
				relatedType: "Lead",
				dueDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
				priority: "Urgent",
				status: "Pending",
				assignedTo: "Lead Rep",
				type: "Call",
				completedAt: null
			};
			setTasks((prev) => [newTask, ...prev]);
		}
		setAutomations((prev) => prev.map((a) => a.id === id ? {
			...a,
			executionCount: (a.executionCount || 0) + 1,
			lastRun: (/* @__PURE__ */ new Date()).toISOString()
		} : a));
		alert(`Playbook "${rule.name}" executed successfully!`);
	};
	const handleSaveAutomation = (auto) => {
		setAutomations((prev) => {
			const idx = prev.findIndex((a) => a.id === auto.id);
			if (idx >= 0) {
				const next = [...prev];
				next[idx] = auto;
				return next;
			}
			return [auto, ...prev];
		});
	};
	const handleDeleteAutomation = (id) => {
		setAutomations((prev) => prev.filter((a) => a.id !== id));
	};
	const handleSaveWATemplate = (tpl) => {
		setWhatsappTemplates((prev) => {
			const idx = prev.findIndex((t) => t.id === tpl.id);
			if (idx >= 0) {
				const next = [...prev];
				next[idx] = tpl;
				return next;
			}
			return [tpl, ...prev];
		});
	};
	const handleDeleteWATemplate = (id) => {
		setWhatsappTemplates((prev) => prev.filter((t) => t.id !== id));
	};
	const handleDispatchWhatsApp = (phone, text = "") => {
		const cleanPhone = (phone || "").replace(/[^0-9]/g, "");
		const url = `https://wa.me/${cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
		window.open(url, "_blank");
	};
	const [whatsappMode, setWhatsappMode] = (0, import_react.useState)(() => {
		return localStorage.getItem("leadpro_whatsapp_mode") || "side-panel";
	});
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_whatsapp_mode", whatsappMode);
		if (lastPhoneRef.current) lastPhoneRef.current = null;
		if (isElectron && ipcRenderer) {
			if (whatsappMode !== "separate-window") ipcRenderer.send("close-whatsapp-window");
		}
	}, [whatsappMode]);
	const [companyName, setCompanyName] = (0, import_react.useState)(() => {
		return localStorage.getItem("leadpro_company_name") || "ameen";
	});
	const [defaultSource, setDefaultSource] = (0, import_react.useState)(() => {
		return localStorage.getItem("leadpro_default_source") || "Google";
	});
	const [autoOpenWhatsapp, setAutoOpenWhatsapp] = (0, import_react.useState)(() => {
		return localStorage.getItem("leadpro_auto_open_wa") === "true";
	});
	const [notificationSound, setNotificationSound] = (0, import_react.useState)(() => {
		return localStorage.getItem("leadpro_notification_sound") !== "false";
	});
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_company_name", companyName);
	}, [companyName]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_default_source", defaultSource);
	}, [defaultSource]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_auto_open_wa", autoOpenWhatsapp);
	}, [autoOpenWhatsapp]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_notification_sound", notificationSound);
	}, [notificationSound]);
	const handleExportBackup = () => {
		const backupObj = {
			app: "LeadPro CRM Enterprise",
			version: "3.0",
			exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
			companyName,
			defaultSource,
			whatsappMode,
			leads,
			deals,
			contacts,
			tasks,
			quotes,
			automations,
			hostingClients,
			servers,
			voices
		};
		const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: "application/json" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `leadpro_enterprise_crm_backup_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
		a.click();
		URL.revokeObjectURL(url);
	};
	const handleImportBackup = (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = (event) => {
			try {
				const data = JSON.parse(event.target.result);
				if (data.leads && Array.isArray(data.leads)) setLeads(data.leads);
				if (data.deals && Array.isArray(data.deals)) setDeals(data.deals);
				if (data.contacts && Array.isArray(data.contacts)) setContacts(data.contacts);
				if (data.tasks && Array.isArray(data.tasks)) setTasks(data.tasks);
				if (data.quotes && Array.isArray(data.quotes)) setQuotes(data.quotes);
				if (data.automations && Array.isArray(data.automations)) setAutomations(data.automations);
				if (data.hostingClients && Array.isArray(data.hostingClients)) setHostingClients(data.hostingClients);
				if (data.servers && Array.isArray(data.servers)) setServers(data.servers);
				if (data.voices && Array.isArray(data.voices)) setVoices(data.voices);
				if (data.companyName) setCompanyName(data.companyName);
				if (data.defaultSource) setDefaultSource(data.defaultSource);
				if (data.whatsappMode) setWhatsappMode(data.whatsappMode);
				alert(`Enterprise CRM Backup imported successfully! Restored ${data.leads?.length || 0} leads, ${data.deals?.length || 0} deals, ${data.contacts?.length || 0} contacts, ${data.tasks?.length || 0} tasks, and ${data.quotes?.length || 0} quotations.`);
			} catch (err) {
				alert("Invalid backup file format. Please upload a valid LeadPro JSON backup.");
			}
		};
		reader.readAsText(file);
		e.target.value = "";
	};
	const handleResetData = () => {
		if (window.confirm("⚠️ WARNING: This will permanently erase all CRM records, deals, contacts, tasks, quotes, leads, and hosting records. Are you sure you want to reset?")) {
			localStorage.clear();
			setLeads([]);
			setDeals(INITIAL_DEALS);
			setContacts(INITIAL_CONTACTS);
			setTasks(INITIAL_TASKS);
			setQuotes(INITIAL_QUOTES);
			setAutomations(INITIAL_AUTOMATIONS);
			setHostingClients([]);
			setServers([]);
			setVoices([]);
			setCompanyName("LeadPro CRM");
			setDefaultSource("Google");
			setWhatsappMode("side-panel");
			alert("All CRM data has been reset to defaults.");
		}
	};
	const [isActivityModalOpen, setIsActivityModalOpen] = (0, import_react.useState)(false);
	const [isActivityHistoryExpanded, setIsActivityHistoryExpanded] = (0, import_react.useState)(false);
	const [activityLead, setActivityLead] = (0, import_react.useState)(null);
	const [activityForm, setActivityForm] = (0, import_react.useState)({
		type: "call",
		outcome: "Answered",
		notes: "",
		status: "In Progress",
		followUpDate: "",
		advanceStage: true
	});
	const [editingHistoryId, setEditingHistoryId] = (0, import_react.useState)(null);
	const [editingHistoryForm, setEditingHistoryForm] = (0, import_react.useState)({
		title: "",
		text: "",
		date: "",
		type: "call"
	});
	const [isEditHistoryModalOpen, setIsEditHistoryModalOpen] = (0, import_react.useState)(false);
	const openActivityModal = (lead) => {
		setActivityLead(lead);
		const nextStage = (lead.followUpStage || 0) + 1;
		const defaultNextDate = calculateNextFollowUp(lead.startDate || lead.date, lead.rating || 3, nextStage);
		setActivityForm({
			type: "call",
			outcome: "Answered",
			notes: "",
			status: lead.status || "In Progress",
			followUpDate: defaultNextDate || lead.followUpDate || "",
			advanceStage: true
		});
		setIsActivityModalOpen(true);
	};
	const syncLeadFollowUpTask = (lead, followUpDate, stage, status) => {
		if (!lead || !followUpDate) return;
		const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		const isClosed = ["Closed", "Dead Lead", "Fake Lead"].includes(status);
		const taskStatus = isClosed ? "Completed" : "Pending";
		const taskPriority = followUpDate <= todayStr ? "Urgent" : "High";
		const stageNum = stage !== void 0 ? stage + 1 : 1;
		const taskTitle = `Follow-up ${stageNum} - ${lead.name || "Lead"}`;
		setTasks((prev) => {
			const idx = prev.findIndex((t) => t.leadId === lead.id && t.status !== "Completed");
			if (idx !== -1) {
				return prev.map((t, i) => i === idx ? {
					...t,
					title: taskTitle,
					relatedTo: lead.name || t.relatedTo,
					dueDate: followUpDate,
					priority: taskPriority,
					status: taskStatus
				} : t);
			}
			return [{
				id: String(Date.now()) + "-fu",
				leadId: lead.id,
				title: taskTitle,
				description: `Follow-up scheduled for ${lead.name || "Lead"}${lead.phone ? ` (${lead.phone})` : ""}`,
				relatedTo: lead.name || "",
				relatedType: "Lead",
				dueDate: followUpDate,
				priority: taskPriority,
				status: taskStatus,
				assignedTo: "Sales Rep",
				type: "Follow-up"
			}, ...prev];
		});
	};
	const handleSaveActivityRecord = (closeModal = true) => {
		if (!activityLead) return;
		const currentLeadData = leads.find((l) => l.id === activityLead.id) || activityLead;
		const nextStage = activityForm.advanceStage ? (currentLeadData.followUpStage || 0) + 1 : currentLeadData.followUpStage || 0;
		const newEntry = {
			id: String(Date.now()),
			type: activityForm.type,
			title: activityForm.type === "call" ? `Phone Call (${activityForm.outcome})` : activityForm.type === "whatsapp" ? "WhatsApp Interaction" : activityForm.type === "meeting" ? "Client Meeting" : activityForm.type === "history" ? "History Log" : "Activity Note",
			date: (new Date()).toISOString().split("T")[0],
			text: activityForm.notes || `Interaction recorded. Outcome: ${activityForm.outcome}`
		};
		const finalFollowUpDone = nextStage >= 7;
		setLeads(leads.map((l) => {
			if (l.id === activityLead.id) return {
				...l,
				status: activityForm.status,
				followUpStage: nextStage,
				followUpDate: finalFollowUpDone ? "" : activityForm.followUpDate,
				history: [newEntry, ...l.history || []]
			};
			return l;
		}));
		if (finalFollowUpDone) {
			setTasks((prev) => prev.map((t) => t.leadId === currentLeadData.id && t.status !== "Completed" ? { ...t, status: "Completed" } : t));
		} else {
			syncLeadFollowUpTask(currentLeadData, activityForm.followUpDate, nextStage, activityForm.status);
		}
		if (closeModal) {
			setIsActivityModalOpen(false);
			setActivityLead(null);
		} else {
			setActivityForm((prev) => ({
				...prev,
				notes: ""
			}));
		}
	};
	const handleSaveActivity = (e) => {
		e.preventDefault();
		handleSaveActivityRecord(true);
	};
	const handleDeleteActivityHistoryItem = (historyId) => {
		if (!activityLead) return;
		if (window.confirm("Are you sure you want to delete this activity log entry?")) {
			setLeads(leads.map((l) => l.id === activityLead.id ? {
				...l,
				history: (l.history || []).filter((h) => h.id !== historyId)
			} : l));
		}
	};
	const handleEditHistoryItem = (historyItem) => {
		setEditingHistoryId(historyItem.id);
		setEditingHistoryForm({
			title: historyItem.title || "",
			text: historyItem.text || "",
			date: historyItem.date || (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
			type: historyItem.type || "note"
		});
		setIsEditHistoryModalOpen(true);
	};
	const handleSaveHistoryItem = (e) => {
		e.preventDefault();
		if (!editingHistoryId) return;
		setLeads(leads.map((l) => {
			if ((l.history || []).some((h) => h.id === editingHistoryId)) {
				const updatedHistory = (l.history || []).map((h) => {
					if (h.id === editingHistoryId) return {
						...h,
						title: editingHistoryForm.title,
						text: editingHistoryForm.text,
						date: editingHistoryForm.date,
						type: editingHistoryForm.type
					};
					return h;
				});
				return {
					...l,
					history: updatedHistory
				};
			}
			return l;
		}));
		setIsEditHistoryModalOpen(false);
		setEditingHistoryId(null);
	};
	const handleDashboardEditActivity = (act) => {
		if (!leads.find((l) => l.id === act.leadId)) return;
		setEditingHistoryId(act.id);
		setEditingHistoryForm({
			title: act.title || "",
			text: act.text || "",
			date: act.date || (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
			type: act.type || "note"
		});
		setIsEditHistoryModalOpen(true);
	};
	const handleDashboardDeleteActivity = (act) => {
		if (window.confirm(`Are you sure you want to delete this activity log entry for ${act.leadName}?`)) setLeads(leads.map((l) => {
			if (l.id === act.leadId) return {
				...l,
				history: (l.history || []).filter((h) => h.id !== act.id)
			};
			return l;
		}));
	};
	const handleDeleteHistoryItem = (historyId) => {
		if (!currentLead) return;
		if (window.confirm("Are you sure you want to delete this activity log entry?")) {
			const updatedHistory = (currentLead.history || []).filter((h) => h.id !== historyId);
			setLeads(leads.map((l) => l.id === currentLead.id ? {
				...l,
				history: updatedHistory
			} : l));
		}
	};
	const [filterSearch, setFilterSearch] = (0, import_react.useState)("");
	const [filterSource, setFilterSource] = (0, import_react.useState)("All");
	const [filterScore, setFilterScore] = (0, import_react.useState)("All");
	const [filterPlace, setFilterPlace] = (0, import_react.useState)("All");
	const [filterFollowUp, setFilterFollowUp] = (0, import_react.useState)("All");
	const [filterStatus, setFilterStatus] = (0, import_react.useState)("All");
	const [archiveSubFilter, setArchiveSubFilter] = (0, import_react.useState)("Dead");
	const [formData, setFormData] = (0, import_react.useState)({
		name: "",
		phone: "",
		place: "",
		source: "Google",
		status: "New",
		startDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
		followUpDate: "",
		rating: 3,
		score: 50,
		actions: [],
		followUpStage: 0,
		notes: "",
		history: []
	});
	const [placeSuggestions, setPlaceSuggestions] = (0, import_react.useState)([]);
	const [isFetchingPlaces, setIsFetchingPlaces] = (0, import_react.useState)(false);
	const [showSuggestions, setShowSuggestions] = (0, import_react.useState)(false);
	const [logType, setLogType] = (0, import_react.useState)("call");
	const [logText, setLogText] = (0, import_react.useState)("");
	const [logCallOutcome, setLogCallOutcome] = (0, import_react.useState)("Answered");
	const [logWhatsAppDirection, setLogWhatsAppDirection] = (0, import_react.useState)("Sent");
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leads", JSON.stringify(leads));
	}, [leads]);
	(0, import_react.useEffect)(() => {
		const reloadFromStorage = () => {
			try {
				const raw = localStorage.getItem("leads");
				if (raw) {
					const parsed = JSON.parse(raw);
					if (Array.isArray(parsed)) setLeads(parsed);
				}
			} catch {
				// ignore
			}
		};
		window.addEventListener("nsdw-crm-leads-updated", reloadFromStorage);
		const onStorage = (e) => {
			if (e.key === "leads") reloadFromStorage();
		};
		window.addEventListener("storage", onStorage);
		return () => {
			window.removeEventListener("nsdw-crm-leads-updated", reloadFromStorage);
			window.removeEventListener("storage", onStorage);
		};
	}, []);
	const [servers, setServers] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leadpro_servers");
		if (saved) return JSON.parse(saved);
		return [
			{
				id: "srv-1",
				name: "US-East Production Node 1",
				ip: "104.24.12.98",
				region: "Virginia, USA",
				status: "Online",
				cpu: 34,
				ram: 58,
				disk: 42,
				bandwidth: "12.4 TB / 20 TB",
				uptime: "99.98%"
			},
			{
				id: "srv-2",
				name: "EU-West Storage Node 3",
				ip: "185.112.45.6",
				region: "Frankfurt, DE",
				status: "Online",
				cpu: 12,
				ram: 84,
				disk: 89,
				bandwidth: "34.1 TB / 50 TB",
				uptime: "99.95%"
			},
			{
				id: "srv-3",
				name: "APAC Web Hosting Shared Node",
				ip: "45.124.9.15",
				region: "Singapore",
				status: "Online",
				cpu: 67,
				ram: 72,
				disk: 63,
				bandwidth: "18.9 TB / 25 TB",
				uptime: "99.99%"
			},
			{
				id: "srv-4",
				name: "Backup Server Node (Staging)",
				ip: "192.168.100.22",
				region: "Local Staging",
				status: "Maintenance",
				cpu: 5,
				ram: 15,
				disk: 92,
				bandwidth: "0.5 TB / 10 TB",
				uptime: "98.50%"
			}
		];
	});
	const [hostingClients, setHostingClients] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leadpro_hosting_clients");
		if (saved) return JSON.parse(saved);
		return [
			{
				id: "host-1",
				clientName: "Alpha Tech Corp",
				domain: "alphatech.com",
				serverId: "srv-1",
				ip: "104.24.12.98",
				packageType: "VPS Hosting",
				price: 49,
				billingCycle: "Monthly",
				status: "Online",
				registrationDate: "2025-01-15",
				expiryDate: "2026-07-15"
			},
			{
				id: "host-2",
				clientName: "Global Retailers Ltd",
				domain: "globalretail.co",
				serverId: "srv-3",
				ip: "45.124.9.15",
				packageType: "Cloud Dedicated",
				price: 199,
				billingCycle: "Monthly",
				status: "Online",
				registrationDate: "2024-11-10",
				expiryDate: "2026-06-20"
			},
			{
				id: "host-3",
				clientName: "Creative Design Studio",
				domain: "creatives.design",
				serverId: "srv-3",
				ip: "45.124.9.15",
				packageType: "Shared Enterprise",
				price: 15,
				billingCycle: "Yearly",
				status: "Online",
				registrationDate: "2025-05-01",
				expiryDate: "2026-06-12"
			},
			{
				id: "host-4",
				clientName: "Legacy Consulting Group",
				domain: "legacyconsulting.biz",
				serverId: "srv-1",
				ip: "104.24.12.98",
				packageType: "VPS Business",
				price: 79,
				billingCycle: "Monthly",
				status: "Offline",
				registrationDate: "2025-03-20",
				expiryDate: "2026-08-20"
			}
		];
	});
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_servers", JSON.stringify(servers));
	}, [servers]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_hosting_clients", JSON.stringify(hostingClients));
	}, [hostingClients]);
	const [voices, setVoices] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("leadpro_voices");
		if (saved !== null) return JSON.parse(saved);
		return [
			{
				id: "v-1",
				name: "Welcome Voice",
				file: "welcome.mp3",
				active: true,
				description: "Welcome greeting to new leads"
			},
			{
				id: "v-2",
				name: "Company Introduction",
				file: "company_intro.mp3",
				active: true,
				description: "Brief introduction about the company"
			},
			{
				id: "v-3",
				name: "Product Information",
				file: "product_info.mp3",
				active: true,
				description: "Details about key products"
			},
			{
				id: "v-4",
				name: "Price Details",
				file: "price_details.mp3",
				active: true,
				description: "Quotation and price breakdown"
			},
			{
				id: "v-5",
				name: "Catalogue Explanation",
				file: "catalogue_explanation.mp3",
				active: true,
				description: "Guiding through the product catalogue"
			},
			{
				id: "v-6",
				name: "Follow-up 1",
				file: "followup_1.mp3",
				active: true,
				description: "Initial follow-up prompt"
			},
			{
				id: "v-7",
				name: "Follow-up 2",
				file: "followup_2.mp3",
				active: true,
				description: "Secondary follow-up query"
			},
			{
				id: "v-8",
				name: "Quotation Explanation",
				file: "quotation_explanation.mp3",
				active: true,
				description: "Details explaining the quote sent"
			},
			{
				id: "v-9",
				name: "Order Confirmation",
				file: "order_confirmation.mp3",
				active: true,
				description: "Order booking confirmation call"
			},
			{
				id: "v-10",
				name: "Dispatch Update",
				file: "dispatch_update.mp3",
				active: true,
				description: "Logistics and delivery update"
			},
			{
				id: "v-11",
				name: "Thank You",
				file: "thank_you.mp3",
				active: true,
				description: "Closing gratitude message"
			}
		];
	});
	const [isVoiceModalOpen, setIsVoiceModalOpen] = (0, import_react.useState)(false);
	const [editingVoiceId, setEditingVoiceId] = (0, import_react.useState)(null);
	const [voiceFormData, setVoiceFormData] = (0, import_react.useState)({
		name: "",
		file: "",
		fileData: "",
		active: true,
		description: ""
	});
	const [sendingVoiceId, setSendingVoiceId] = (0, import_react.useState)(null);
	const handleDeleteAllVoices = () => {
		if (window.confirm("⚠️ ARE YOU SURE? This will permanently delete ALL voice recordings from your library.")) {
			setVoices([]);
			localStorage.setItem("leadpro_voices", JSON.stringify([]));
		}
	};
	const [isDirectSendModalOpen, setIsDirectSendModalOpen] = (0, import_react.useState)(false);
	const [directSendVoice, setDirectSendVoice] = (0, import_react.useState)(null);
	const [directSendLead, setDirectSendLead] = (0, import_react.useState)(null);
	const [activeVoiceTab, setActiveVoiceTab] = (0, import_react.useState)("upload");
	const [isRecording, setIsRecording] = (0, import_react.useState)(false);
	const [mediaRecorder, setMediaRecorder] = (0, import_react.useState)(null);
	const [recordingSeconds, setRecordingSeconds] = (0, import_react.useState)(0);
	const [recordedUrl, setRecordedUrl] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		let interval = null;
		if (isRecording) interval = setInterval(() => {
			setRecordingSeconds((prev) => prev + 1);
		}, 1e3);
		else clearInterval(interval);
		return () => clearInterval(interval);
	}, [isRecording]);
	(0, import_react.useEffect)(() => {
		if (!isVoiceModalOpen) {
			setIsRecording(false);
			setRecordedUrl(null);
			setRecordingSeconds(0);
			setActiveVoiceTab("upload");
			if (mediaRecorder && mediaRecorder.state !== "inactive") try {
				mediaRecorder.stop();
			} catch (e) { }
		}
	}, [isVoiceModalOpen]);
	const formatRecordingTime = (secs) => {
		return `${Math.floor(secs / 60).toString().padStart(2, "0")}:${(secs % 60).toString().padStart(2, "0")}`;
	};
	const startRecording = async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
			const recorder = new MediaRecorder(stream);
			const chunks = [];
			recorder.ondataavailable = (e) => {
				if (e.data.size > 0) chunks.push(e.data);
			};
			recorder.onstop = () => {
				const audioBlob = new Blob(chunks, { type: "audio/webm" });
				setRecordedUrl(URL.createObjectURL(audioBlob));
				const reader = new FileReader();
				reader.onloadend = () => {
					setVoiceFormData((prev) => ({
						...prev,
						file: `recording_${Date.now()}.webm`,
						fileData: reader.result
					}));
				};
				reader.readAsDataURL(audioBlob);
				stream.getTracks().forEach((track) => track.stop());
			};
			recorder.start();
			setMediaRecorder(recorder);
			setIsRecording(true);
			setRecordingSeconds(0);
			setRecordedUrl(null);
		} catch (err) {
			console.error("Failed to access microphone:", err);
			alert("Microphone access denied or not available. Please verify permissions.");
		}
	};
	const stopRecording = () => {
		if (mediaRecorder && mediaRecorder.state !== "inactive") {
			mediaRecorder.stop();
			setIsRecording(false);
		}
	};
	(0, import_react.useEffect)(() => {
		localStorage.setItem("leadpro_voices", JSON.stringify(voices));
	}, [voices]);
	const [playingVoiceId, setPlayingVoiceId] = (0, import_react.useState)(null);
	const audioPlayerRef = (0, import_react.useRef)(null);
	const lastPhoneRef = (0, import_react.useRef)(null);
	const webviewRef = (0, import_react.useRef)(null);
	const injectWppScriptIntoWebview = (webview, callback) => {
		const handleInjectedCode = (code) => {
			webview.executeJavaScript(code).then(() => {
				console.log("WPPConnect WA-JS successfully injected into webview!");
				webview.executeJavaScript(`
          new Promise((resolve) => {
            if (window.WPP && window.WPP.isReady) {
              resolve(true);
            } else if (window.WPP && window.WPP.loader) {
              WPP.loader.onReady(() => resolve(true));
            } else {
              resolve(false);
            }
          })
        `).then((readyNow) => {
					if (callback) callback(readyNow);
				}).catch(() => {
					if (callback) callback(false);
				});
			}).catch((err) => {
				console.error("Failed to execute WA-JS injection:", err);
				if (callback) callback(false);
			});
		};
		if (isElectron && ipcRenderer) {
			ipcRenderer.send("get-wpp-script");
			const onReply = (event, response) => {
				if (response.success) handleInjectedCode(response.code);
				else {
					console.error("Failed to get WPP script from main process:", response.error);
					if (callback) callback(false);
				}
				ipcRenderer.removeListener("get-wpp-script-reply", onReply);
			};
			ipcRenderer.on("get-wpp-script-reply", onReply);
		} else fetch("/wppconnect-wa.js").then((r) => r.text()).then((code) => handleInjectedCode(code)).catch((err) => {
			console.error("Failed to fetch wppconnect-wa.js:", err);
			if (callback) callback(false);
		});
	};
	const handleWebviewDomReady = () => {
		const webview = webviewRef.current;
		if (!webview) return;
		injectWppScriptIntoWebview(webview, (success) => {
			if (success) console.log("WPP ready in webview via DOM ready event");
		});
	};
	const webviewRefCallback = (el) => {
		if (el) {
			webviewRef.current = el;
			el.removeEventListener("dom-ready", handleWebviewDomReady);
			el.addEventListener("dom-ready", handleWebviewDomReady);
			el.addEventListener("console-message", (e) => {
				console.log("[Webview Console]", e.message);
			});
		}
	};
	const handlePlayVoice = (voice) => {
		if (playingVoiceId === voice.id) {
			if (audioPlayerRef.current) audioPlayerRef.current.pause();
			setPlayingVoiceId(null);
			return;
		}
		if (audioPlayerRef.current) {
			audioPlayerRef.current.pause();
			audioPlayerRef.current = null;
		}
		let audioSrc = "";
		if (voice.fileData) audioSrc = voice.fileData;
		else audioSrc = getSilentFallbackForFile(voice.file);
		try {
			const audio = new Audio(audioSrc);
			audioPlayerRef.current = audio;
			setPlayingVoiceId(voice.id);
			audio.play().catch((err) => {
				console.error("Audio playback failed:", err);
				setPlayingVoiceId(null);
			});
			audio.onended = () => {
				setPlayingVoiceId(null);
				audioPlayerRef.current = null;
			};
		} catch (err) {
			console.error("Failed to create Audio object:", err);
			setPlayingVoiceId(null);
		}
	};
	(0, import_react.useEffect)(() => {
		if (audioPlayerRef.current) {
			audioPlayerRef.current.pause();
			audioPlayerRef.current = null;
			setPlayingVoiceId(null);
		}
	}, [activeTab]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (audioPlayerRef.current) audioPlayerRef.current.pause();
		};
	}, []);
	const [whatsappStatusText, setWhatsappStatusText] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (isElectron && ipcRenderer) {
			const handleVoiceClipReply = (event, response) => {
				const { success, filePath, phone, base64Data, error, isSeparateWindow } = response;
				if (success) {
					console.log("Audio clip written to OS clipboard. Path:", filePath);
					if (isSeparateWindow) return;
					const webview = document.getElementById("whatsapp-webview");
					if (webview) {
						let formattedPhone = (phone || "").replace(/[^0-9]/g, "");
						if (formattedPhone.length === 10) formattedPhone = "91" + formattedPhone;
						const chatId = `${formattedPhone}@c.us`;
						const chatUrl = `https://web.whatsapp.com/send?phone=${formattedPhone}`;
						const triggerClipboardFallback = () => {
							if (lastPhoneRef.current !== formattedPhone) {
								lastPhoneRef.current = formattedPhone;
								webview.src = chatUrl;
								setWhatsappStatusText("🔍 Loading Customer Chat...");
								const onLoaded = () => {
									webview.removeEventListener("dom-ready", onLoaded);
									startIntervalCheck();
								};
								webview.addEventListener("dom-ready", onLoaded);
							} else {
								setWhatsappStatusText("🔍 Opening Chat...");
								startIntervalCheck();
							}
							function startIntervalCheck() {
								let attempts = 0;
								const interval = setInterval(() => {
									attempts++;
									const safeFileName = response && response.fileName ? response.fileName : "voice_message.mp3";
									const checkScript = `
                    (() => {
                      try {
                        const base64Data = "${(base64Data || "").replace(/"/g, "\\\"").replace(/\n/g, "")}";
                        const fileName = "${safeFileName.replace(/"/g, "\\\"")}";
                        
                        const parts = base64Data.split(',');
                        if (parts.length > 1) {
                          const bstr = atob(parts[1]);
                          let n = bstr.length;
                          const u8arr = new Uint8Array(n);
                          while (n--) {
                            u8arr[n] = bstr.charCodeAt(n);
                          }
                          const blob = new Blob([u8arr], { type: 'audio/mp3' });
                          const file = new File([blob], fileName, { type: 'audio/mp3' });
                          const dt = new DataTransfer();
                          dt.items.add(file);

                          const fileInputs = Array.from(document.querySelectorAll('input[type="file"]'));
                          for (const input of fileInputs) {
                            try {
                              input.files = dt.files;
                              input.dispatchEvent(new Event('change', { bubbles: true }));
                            } catch(e) {}
                          }

                          const inputEl = document.querySelector('footer div[contenteditable="true"]') ||
                                          document.querySelector('div[contenteditable="true"]') || 
                                          document.querySelector('div[data-tab="10"]');
                          if (inputEl) {
                            inputEl.focus();
                            try {
                              const pasteEvent = new ClipboardEvent('paste', {
                                clipboardData: dt,
                                bubbles: true,
                                cancelable: true
                              });
                              inputEl.dispatchEvent(pasteEvent);
                            } catch(e) {}
                            return true;
                          }
                        }
                      } catch(e) {
                        console.error("Synthetic file injection error:", e);
                      }

                      const inputEl = document.querySelector('footer div[contenteditable="true"]') ||
                                      document.querySelector('div[contenteditable="true"]') || 
                                      document.querySelector('div[data-tab="10"]');
                      if (inputEl) {
                        inputEl.focus();
                        try {
                          const range = document.createRange();
                          const sel = window.getSelection();
                          range.selectNodeContents(inputEl);
                          range.collapse(false);
                          sel.removeAllRanges();
                          sel.addRange(range);
                        } catch (e) {}
                        return true;
                      }
                      return false;
                    })()
                  `;
									webview.executeJavaScript(checkScript).then((focused) => {
										if (focused) {
											clearInterval(interval);
											setWhatsappStatusText("🎙️ Pasting Audio File...");
											try {
												webview.focus();
												webview.paste();
												webview.executeJavaScript(`
                          (() => {
                            return new Promise((resolve) => {
                              let count = 0;
                              const poll = setInterval(() => {
                                count++;
                                const sendBtn = document.querySelector('span[data-icon="send"]') ||
                                                document.querySelector('button[aria-label="Send"]') ||
                                                document.querySelector('div[aria-label="Send"]') ||
                                                document.querySelector('span[data-icon="send-light"]') ||
                                                document.querySelector('[data-testid="send"]') ||
                                                document.querySelector('[data-icon="send"]');
                                if (sendBtn) {
                                  clearInterval(poll);
                                  try {
                                    const target = sendBtn.closest('button') || sendBtn.closest('div[role="button"]') || sendBtn;
                                    target.click();
                                    resolve(true);
                                  } catch(e) { resolve(false); }
                                } else if (count >= 15) {
                                  clearInterval(poll);
                                  resolve(false);
                                }
                              }, 200);
                            });
                          })()
                        `).then((clicked) => {
													if (!clicked) {
														webview.sendInputEvent({
															type: "keyDown",
															keyCode: "Enter"
														});
														webview.sendInputEvent({
															type: "char",
															keyCode: "Enter"
														});
														webview.sendInputEvent({
															type: "keyUp",
															keyCode: "Enter"
														});
													}
													setWhatsappStatusText("✅ Sent Successfully!");
													setTimeout(() => {
														setWhatsappStatusText("");
													}, 2e3);
												}).catch(() => {
													setWhatsappStatusText("✅ Sent Successfully!");
													setTimeout(() => {
														setWhatsappStatusText("");
													}, 2e3);
												});
											} catch (err) {
												console.error("Error focusing or pasting in webview:", err);
												setWhatsappStatusText("⚠️ Action Failed");
												setTimeout(() => setWhatsappStatusText(""), 2e3);
											}
										} else if (attempts > 80) {
											clearInterval(interval);
											setWhatsappStatusText("⚠️ Chat Load Timeout");
											setTimeout(() => setWhatsappStatusText(""), 3e3);
										}
									}).catch((err) => {
										console.error("Error checking focus in webview:", err);
									});
								}, 500);
							}
						};
						const sendViaWpp = () => {
							const wppSendScript = `
                (async () => {
                  if (window.WPP) {
                    if (!window.WPP.isReady) {
                      await new Promise((resolve) => {
                        if (window.WPP.loader && typeof window.WPP.loader.onReady === 'function') {
                          window.WPP.loader.onReady(() => resolve());
                        } else {
                          resolve();
                        }
                        setTimeout(resolve, 8000);
                      });
                    }
                  }

                  if (window.WPP && window.WPP.isReady) {
                    try {
                      let targetId = '${chatId}';
                      try {
                        if (window.WPP.chat && typeof window.WPP.chat.find === 'function') {
                          const chat = await window.WPP.chat.find('${chatId}');
                          if (chat && chat.id) {
                            targetId = chat.id.toString();
                          }
                        } else if (window.WPP.contact && typeof window.WPP.contact.queryExists === 'function') {
                          const result = await window.WPP.contact.queryExists('${chatId}');
                          if (result && result.jid) {
                            targetId = result.jid.toString();
                          }
                        }
                      } catch (e) {
                        console.error('Failed to find or query contact exists:', e);
                      }

                      await WPP.chat.sendFileMessage(targetId, '${base64Data}', {
                        type: 'audio',
                        isPtt: true
                      });

                      try {
                        if (typeof WPP.chat.openChat === 'function') {
                          await WPP.chat.openChat(targetId);
                        } else if (typeof WPP.chat.openChatBottom === 'function') {
                          await WPP.chat.openChatBottom(targetId);
                        }
                      } catch (e) {
                        console.error('Failed to open chat UI:', e);
                      }
                      return { success: true };
                    } catch (err) {
                      return { success: false, error: err.message };
                    }
                  }
                  return { success: false, error: 'WPP is not ready' };
                })()
              `;
							webview.executeJavaScript(wppSendScript).then((res) => {
								if (res && res.success) {
									setWhatsappStatusText("✅ Sent Successfully!");
									setTimeout(() => setWhatsappStatusText(""), 2e3);
								} else {
									console.log("WA-JS sending failed, falling back to clipboard paste:", res ? res.error : "unknown");
									triggerClipboardFallback();
								}
							}).catch((err) => {
								console.error("WA-JS executeJavaScript rejected, falling back to clipboard paste:", err);
								triggerClipboardFallback();
							});
						};
						setWhatsappStatusText("🎙️ Sending Voice Note...");
						webview.executeJavaScript(`typeof window.WPP !== 'undefined' && window.WPP.isReady`).then((isReady) => {
							if (isReady) sendViaWpp();
							else injectWppScriptIntoWebview(webview, (readyNow) => {
								if (readyNow) sendViaWpp();
								else triggerClipboardFallback();
							});
						}).catch(() => triggerClipboardFallback());
					}
				} else {
					console.error("Direct clipboard writing failed in main process:", error);
					setWhatsappStatusText("⚠️ Direct Copy Failed");
					setTimeout(() => setWhatsappStatusText(""), 2e3);
					alert(`Error sending voice clip directly: ${error}`);
				}
			};
			const handleClosed = () => {
				setWhatsappMode("side-panel");
			};
			const handleStatus = (event, response) => {
				const { status, error } = response;
				if (status === "loading-chat") setWhatsappStatusText("🔍 Opening Chat (Window)...");
				else if (status === "pasting") setWhatsappStatusText("🎙️ Pasting Clip (Window)...");
				else if (status === "success") {
					setWhatsappStatusText("✅ Sent (Window)!");
					setTimeout(() => setWhatsappStatusText(""), 2e3);
				} else if (status === "timeout") {
					setWhatsappStatusText("⚠️ Load Timeout (Window)");
					setTimeout(() => setWhatsappStatusText(""), 3e3);
				} else if (status === "failed") {
					setWhatsappStatusText("⚠️ Action Failed");
					setTimeout(() => setWhatsappStatusText(""), 2e3);
				}
			};
			ipcRenderer.on("send-voice-clip-reply", handleVoiceClipReply);
			ipcRenderer.on("whatsapp-window-closed", handleClosed);
			ipcRenderer.on("send-voice-clip-status", handleStatus);
			return () => {
				ipcRenderer.removeListener("send-voice-clip-reply", handleVoiceClipReply);
				ipcRenderer.removeListener("whatsapp-window-closed", handleClosed);
				ipcRenderer.removeListener("send-voice-clip-status", handleStatus);
			};
		}
	}, []);
	(0, import_react.useEffect)(() => {
		if (whatsappMode === "separate-window" && isElectron && ipcRenderer) ipcRenderer.send("open-whatsapp-window");
	}, []);
	const [isServerModalOpen, setIsServerModalOpen] = (0, import_react.useState)(false);
	const [isClientModalOpen, setIsClientModalOpen] = (0, import_react.useState)(false);
	const [editingServerId, setEditingServerId] = (0, import_react.useState)(null);
	const [editingClientId, setEditingClientId] = (0, import_react.useState)(null);
	const [serverFormData, setServerFormData] = (0, import_react.useState)({
		name: "",
		ip: "",
		region: "",
		status: "Online",
		cpu: 20,
		ram: 20,
		disk: 20,
		bandwidth: "0 TB / 10 TB",
		uptime: "100.00%"
	});
	const [clientFormData, setClientFormData] = (0, import_react.useState)({
		clientName: "",
		domain: "",
		serverId: "srv-1",
		packageType: "Shared Basic",
		price: 10,
		billingCycle: "Monthly",
		status: "Online",
		registrationDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
		expiryDate: new Date(Date.now() + 720 * 60 * 60 * 1e3).toISOString().split("T")[0]
	});
	const [pingStatus, setPingStatus] = (0, import_react.useState)({});
	const [filterHostingSearch, setFilterHostingSearch] = (0, import_react.useState)("");
	const [filterHostingServer, setFilterHostingServer] = (0, import_react.useState)("All");
	const [filterHostingStatus, setFilterHostingStatus] = (0, import_react.useState)("All");
	(0, import_react.useEffect)(() => {
		const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		const today = /* @__PURE__ */ new Date();
		today.setHours(0, 0, 0, 0);
		setLeads((prevLeads) => {
			let updated = false;
			const nextLeads = prevLeads.map((lead) => {
				if (!(lead.status !== "Dead Lead" && lead.status !== "Fake Lead" && lead.status !== "Closed")) return lead;
				let lastActivityDateStr = lead.startDate || lead.date;
				if (lead.history && lead.history.length > 0) {
					const dates = lead.history.map((h) => new Date(h.date)).filter((d) => !isNaN(d));
					if (dates.length > 0) lastActivityDateStr = new Date(Math.max(...dates)).toISOString().split("T")[0];
				}
				const lastActivityDate = new Date(lastActivityDateStr);
				lastActivityDate.setHours(0, 0, 0, 0);
				const diffTime = today - lastActivityDate;
				if (Math.round(diffTime / (1e3 * 60 * 60 * 24)) >= 30) {
					updated = true;
					const entry = {
						id: String(Date.now() + Math.random()),
						type: "system",
						date: todayStr,
						text: `Automatically moved to "Dead Lead" status due to 30 days of inactivity.`
					};
					return {
						...lead,
						status: "Dead Lead",
						history: [entry, ...lead.history || []]
					};
				}
				let unsuccessfulAttempts = 0;
				const history = lead.history || [];
				for (let i = 0; i < history.length; i++) {
					const h = history[i];
					if (h.type === "system" && h.text.includes("restored")) break;
					if (h.type === "call") if (h.details?.outcome !== "Answered") unsuccessfulAttempts++;
					else break;
					else if (h.type === "whatsapp") {
						if (h.details?.direction === "Received") break;
					} else if (h.type === "system" && h.text.includes("advanced")) unsuccessfulAttempts++;
				}
				if (unsuccessfulAttempts >= 5) {
					updated = true;
					const entry = {
						id: String(Date.now() + Math.random()),
						type: "system",
						date: todayStr,
						text: `Automatically moved to "Dead Lead" status due to 5 consecutive unsuccessful contact attempts.`
					};
					return {
						...lead,
						status: "Dead Lead",
						history: [entry, ...lead.history || []]
					};
				}
				return lead;
			});
			return updated ? nextLeads : prevLeads;
		});
	}, []);
	// Automatically align active leads whose followUpDate is missing or stuck on startDate after advancing stage
	(0, import_react.useEffect)(() => {
		setLeads((prevLeads) => {
			let changed = false;
			const next = prevLeads.map((lead) => {
				if (lead.status === "Dead Lead" || lead.status === "Fake Lead" || lead.status === "Closed") return lead;
				const stage = lead.followUpStage || 0;
				const start = lead.startDate || lead.date;
				if (stage < 7 && start && (!lead.followUpDate || (stage >= 1 && lead.followUpDate === start))) {
					const expectedDate = calculateNextFollowUp(start, lead.rating || 3, stage);
					if (expectedDate && expectedDate !== lead.followUpDate) {
						changed = true;
						return { ...lead, followUpDate: expectedDate };
					}
				}
				return lead;
			});
			return changed ? next : prevLeads;
		});
	}, []);
	(0, import_react.useEffect)(() => {
		runSmartOverdueScheduler(new Date());
	}, [leads]);
	const calculateNextFollowUp = (startDate, rating, stage) => {
		const rules = FOLLOW_UP_RULES[rating]?.intervals;
		if (!rules || stage >= rules.length || !startDate) return "";
		const clean = String(startDate).slice(0, 10);
		const date = new Date(`${clean}T00:00:00`);
		if (Number.isNaN(date.getTime())) return "";
		date.setDate(date.getDate() + rules[stage]);
		const y = date.getFullYear();
		const m = String(date.getMonth() + 1).padStart(2, "0");
		const d = String(date.getDate()).padStart(2, "0");
		return `${y}-${m}-${d}`;
	};
	const advanceFollowUp = (lead) => {
		const currentStage = lead.followUpStage !== void 0 ? lead.followUpStage : 0;
		const sentStage = currentStage + 1;
		const nextStage = sentStage + 1;
		const nextMeta = FOLLOW_UP_STAGE_META[nextStage];

		const today = new Date();
		const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
		const createdDate = lead.startDate || lead.date || todayStr;
		const nextDateStr = sentStage < 7 ? calculateNextFollowUp(createdDate, lead.rating || 3, sentStage) : "";

		setLeads(leads.map((l) => {
			if (l.id === lead.id) {
				const history = l.history || [];
				const existingSchedule = l.followup_schedule || [];

				const updatedSchedule = existingSchedule.map(item => {
					if (item.stage === sentStage || item.day_label === `Follow-up ${sentStage}` || item.day_label === `Day ${sentStage}`) {
						return { ...item, status: "sent", sent_date: todayStr };
					}
					return item;
				});

				const nextRecordExists = updatedSchedule.some(item => item.stage === nextStage || item.day_label === `Follow-up ${nextStage}`);
				if (!nextRecordExists && sentStage < 7) {
					updatedSchedule.push({
						id: `${l.id}-${nextStage}-${Date.now()}`,
						stage: nextStage,
						day_label: nextMeta ? `${nextMeta.activity} (Day ${nextMeta.day} - ${nextMeta.action})` : `Follow-up ${nextStage}`,
						scheduled_date: nextDateStr,
						status: "pending"
					});
				}

				const sentMeta = FOLLOW_UP_STAGE_META[sentStage];
				const entry = {
					id: String(Date.now()),
					type: "system",
					date: todayStr,
					title: sentMeta ? `${sentMeta.activity} Sent (${sentMeta.action})` : "Follow-up Sent",
					text: sentStage < 7 && nextMeta
						? `${sentMeta?.activity || `Follow-up ${sentStage}`} completed. ${nextMeta.activity} (${nextMeta.action}) scheduled for ${nextDateStr} (Day ${nextMeta.day}).`
						: `Final Follow-up (Day 14 - Critical alert) completed.`
				};

				return {
					...l,
					followUpStage: sentStage,
					followUpDate: sentStage < 7 ? nextDateStr : "",
					followup_schedule: updatedSchedule,
					history: [entry, ...history]
				};
			}
			return l;
		}));
		if (sentStage < 7) {
			syncLeadFollowUpTask(lead, nextDateStr, sentStage, lead.status);
		} else {
			setTasks((prev) => prev.map((t) => t.leadId === lead.id && t.status !== "Completed" ? { ...t, status: "Completed" } : t));
		}
	};
	const handleInputChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({
			...prev,
			[name]: value
		}));
		if (name === "startDate" || name === "rating") setFormData((prev) => {
			const r = name === "rating" ? parseInt(value) : prev.rating;
			const d = name === "startDate" ? value : prev.startDate;
			return {
				...prev,
				followUpDate: calculateNextFollowUp(d, r, prev.followUpStage || 0)
			};
		});
		if (name === "place") setShowSuggestions(true);
	};
	const handleActionToggle = (actionId) => {
		setFormData((prev) => {
			const newActions = prev.actions.includes(actionId) ? prev.actions.filter((id) => id !== actionId) : [...prev.actions, actionId];
			const newScore = calculateScoreFromActions(newActions);
			const newRating = getCategoryFromScore(newScore).rating;
			let newStatus = prev.status;
			if (actionId === "fake_lead") {
				if (newActions.includes("fake_lead")) newStatus = "Fake Lead";
				else if (prev.status === "Fake Lead") newStatus = "In Progress";
			}
			return {
				...prev,
				actions: newActions,
				score: newScore,
				rating: newRating,
				status: newStatus,
				followUpDate: calculateNextFollowUp(prev.startDate, newRating, prev.followUpStage || 0)
			};
		});
	};
	(0, import_react.useEffect)(() => {
		const fetchPlaces = async () => {
			if (!formData.place || formData.place.trim().length < 2 || !showSuggestions) {
				setPlaceSuggestions([]);
				return;
			}
			setIsFetchingPlaces(true);
			try {
				const query = encodeURIComponent(formData.place);
				setPlaceSuggestions((await (await fetch(`https://photon.komoot.io/api/?q=${query}&lat=10.8505&lon=76.2711&limit=5`)).json()).features || []);
			} catch (err) {
				console.error("Error fetching places:", err);
			} finally {
				setIsFetchingPlaces(false);
			}
		};
		const debounceTimer = setTimeout(() => {
			fetchPlaces();
		}, 500);
		return () => clearTimeout(debounceTimer);
	}, [formData.place, showSuggestions]);
	const selectPlace = (placeName) => {
		setFormData((prev) => ({
			...prev,
			place: placeName
		}));
		setShowSuggestions(false);
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		const normalizePhone = (p) => (p ? String(p).replace(/[^0-9]/g, "") : "");
		const currentNormalized = normalizePhone(formData.phone);
		if (currentNormalized.length > 0) {
			const duplicateLead = leads.find((lead) => {
				if (editingId && lead.id === editingId) return false;
				const leadNorm = normalizePhone(lead.phone);
				return leadNorm.length > 0 && leadNorm === currentNormalized;
			});
			if (duplicateLead) {
				alert(`Error: A lead named "${duplicateLead.name}" already exists with this phone number in the CRM.`);
				return;
			}
		}
		const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		if (editingId) setLeads(leads.map((lead) => {
			if (lead.id === editingId) {
				const history = lead.history || [];
				const systemLogs = [];
				if (lead.status !== formData.status) systemLogs.push({
					id: String(Date.now() + 1),
					type: "system",
					date: todayStr,
					text: `Status changed from "${lead.status}" to "${formData.status}"`
				});
				if (lead.score !== formData.score) systemLogs.push({
					id: String(Date.now() + 2),
					type: "system",
					date: todayStr,
					text: `Score updated from ${lead.score} to ${formData.score}`
				});
				if (lead.source !== formData.source) systemLogs.push({
					id: String(Date.now() + 3),
					type: "system",
					date: todayStr,
					text: `Source updated from "${lead.source}" to "${formData.source}"`
				});
				return {
					...formData,
					id: editingId,
					date: formData.startDate || lead.date,
					history: [...systemLogs, ...history]
				};
			}
			return lead;
		}));
		else {
			const newId = String(Date.now());
			const newDate = formData.startDate || todayStr;
			const initialHistory = [{
				id: String(Date.now()),
				type: "system",
				date: newDate,
				text: "Lead created in CRM"
			}];
			setLeads([{
				...formData,
				id: newId,
				date: newDate,
				owner_id: currentUser?.id || "user-admin-1",
				owner_name: currentUser?.name || "Owner / Admin",
				history: initialHistory
			}, ...leads]);
		}
		closeModal();
	};
	const openModal = (lead = null) => {
		if (lead) {
			let initialActions = lead.actions || [];
			let initialScore = lead.score !== void 0 ? lead.score : lead.rating === 5 ? 95 : lead.rating === 4 ? 80 : lead.rating === 3 ? 55 : lead.rating === 2 ? 30 : 10;
			let initialRating = lead.rating || 3;
			setFormData({
				...lead,
				startDate: lead.startDate || (lead.date && lead.date.includes("-") ? lead.date : (/* @__PURE__ */ new Date()).toISOString().split("T")[0]),
				followUpDate: lead.followUpDate || "",
				rating: initialRating,
				score: initialScore,
				actions: initialActions,
				followUpStage: lead.followUpStage || 0,
				source: lead.source || "Google",
				history: lead.history || []
			});
			setEditingId(lead.id);
		} else {
			const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
			setFormData({
				name: "",
				phone: "",
				place: "",
				source: "Google",
				status: "New",
				startDate: today,
				followUpDate: calculateNextFollowUp(today, 3, 0),
				rating: 3,
				score: 50,
				actions: [],
				followUpStage: 0,
				notes: "",
				history: []
			});
			setEditingId(null);
		}
		setIsModalOpen(true);
	};
	const closeModal = () => {
		setIsModalOpen(false);
		setEditingId(null);
	};
	const deleteLead = (id) => {
		if (window.confirm("Are you sure you want to delete this lead?")) {
			setLeads(leads.filter((lead) => lead.id !== id));
			if (selectedLeadId === id) {
				setSelectedLeadId(null);
				setActiveTab("leads");
			}
		}
	};
	const updateStatus = (id, newStatus) => {
		const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		setLeads(leads.map((lead) => {
			if (lead.id === id) {
				const history = lead.history || [];
				const entry = {
					id: String(Date.now()),
					type: "system",
					date: todayStr,
					text: `Status changed from "${lead.status}" to "${newStatus}"`
				};
				return {
					...lead,
					status: newStatus,
					history: [entry, ...history]
				};
			}
			return lead;
		}));
	};
	const rescheduleFollowUp = (id, newDate) => {
		const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		const targetLead = leads.find((l) => l.id === id);
		setLeads(leads.map((lead) => {
			if (lead.id === id) {
				const history = lead.history || [];
				const entry = {
					id: String(Date.now()),
					type: "system",
					date: todayStr,
					text: `Follow-up rescheduled to ${newDate}`
				};
				return {
					...lead,
					followUpDate: newDate,
					history: [entry, ...history]
				};
			}
			return lead;
		}));
		if (targetLead) {
			syncLeadFollowUpTask(targetLead, newDate, targetLead.followUpStage, targetLead.status);
		}
	};
	const restoreLead = (id) => {
		const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		setLeads(leads.map((lead) => {
			if (lead.id === id) {
				const history = lead.history || [];
				const entry = {
					id: String(Date.now()),
					type: "system",
					date: todayStr,
					text: `Lead restored to Active leads list.`
				};
				const cleanActions = (lead.actions || []).filter((act) => act !== "fake_lead");
				const cleanScore = calculateScoreFromActions(cleanActions);
				const cleanRating = getCategoryFromScore(cleanScore).rating;
				return {
					...lead,
					status: "In Progress",
					actions: cleanActions,
					score: cleanScore,
					rating: cleanRating,
					history: [entry, ...history]
				};
			}
			return lead;
		}));
	};
	const addManualLog = (e) => {
		e.preventDefault();
		if (!logText.trim()) return;
		const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		let logTitle = "";
		let details = {};
		if (logType === "call") {
			logTitle = `Call Logged: ${logCallOutcome}`;
			details = { outcome: logCallOutcome };
		} else if (logType === "whatsapp") {
			logTitle = `WhatsApp: ${logWhatsAppDirection === "Sent" ? "Message Sent" : "Reply Received"}`;
			details = { direction: logWhatsAppDirection };
		} else logTitle = "Note Added";
		setLeads(leads.map((lead) => {
			if (lead.id === selectedLeadId) {
				const history = lead.history || [];
				const entry = {
					id: String(Date.now()),
					type: logType,
					date: todayStr,
					text: logText,
					title: logTitle,
					details
				};
				return {
					...lead,
					history: [entry, ...history]
				};
			}
			return lead;
		}));
		setLogText("");
	};
	const getStatusColor = (statusValue) => {
		if (statusValue === "Quote Sended" || statusValue === "Quote Sent") return "quote-sent";
		if (statusValue === "Requirement Received" || statusValue === "Quote Received") return "quote-received";
		return STATUSES.find((s) => s.value === statusValue)?.color || "new";
	};
	const getFollowUpStatus = (dateStr) => {
		if (!dateStr) return null;
		const today = /* @__PURE__ */ new Date();
		today.setHours(0, 0, 0, 0);
		const clean = String(dateStr).slice(0, 10);
		const followUp = new Date(`${clean}T00:00:00`);
		if (Number.isNaN(followUp.getTime())) return null;
		followUp.setHours(0, 0, 0, 0);
		const diffTime = followUp - today;
		const diffDays = Math.round(diffTime / (1e3 * 60 * 60 * 24));
		if (diffDays < 0) return {
			label: "Overdue",
			color: "#ffffff",
			bg: "#dc2626",
			border: "1px solid #b91c1c",
			days: Math.abs(diffDays)
		};
		if (diffDays === 0) return {
			label: "Due Today",
			color: "#92400e",
			bg: "#fef3c7",
			border: "1px solid #f59e0b",
			days: 0
		};
		if (diffDays === 1) return {
			label: "Tomorrow",
			color: "#1d4ed8",
			bg: "#dbeafe",
			border: "1px solid #93c5fd",
			days: 1
		};
		return {
			label: `Upcoming (${diffDays}d)`,
			color: "#5b21b6",
			bg: "#ede9fe",
			border: "1px solid #c4b5fd",
			days: diffDays
		};
	};
	const isArchived = (lead) => {
		return lead.status === "Closed" || lead.status === "Dead Lead" || lead.status === "Fake Lead";
	};
	const isActive = (lead) => {
		return !isArchived(lead);
	};
	const scopedLeads = leads.filter(canAccessCrmRecord);
	const scopedDeals = deals.filter(canAccessCrmRecord);
	const scopedContacts = contacts.filter(canAccessCrmRecord);
	const scopedTasks = tasks.filter(canAccessCrmRecord);
	const scopedQuotes = quotes.filter(canAccessCrmRecord);
	const activeLeads = scopedLeads.filter(isActive);
	const archivedLeadsList = scopedLeads.filter(isArchived);
	const archiveCount = archivedLeadsList.length;
	const uniquePlaces = ["All", ...new Set(activeLeads.map((l) => l.place).filter((p) => p))];
	const filteredActiveLeads = activeLeads.filter((lead) => {
		const matchesSearch = lead.name.toLowerCase().includes(filterSearch.toLowerCase()) || lead.phone.includes(filterSearch) || lead.place && lead.place.toLowerCase().includes(filterSearch.toLowerCase());
		const matchesSource = filterSource === "All" || lead.source === filterSource;
		let matchesScore = true;
		if (filterScore !== "All") {
			const score = lead.score !== void 0 ? lead.score : 50;
			if (filterScore === "Very Hot") matchesScore = score >= 90;
			else if (filterScore === "Hot") matchesScore = score >= 70 && score < 90;
			else if (filterScore === "Warm") matchesScore = score >= 40 && score < 70;
			else if (filterScore === "Cold") matchesScore = score >= 20 && score < 40;
			else if (filterScore === "Very Cold") matchesScore = score < 20;
		}
		const matchesPlace = filterPlace === "All" || lead.place === filterPlace;
		let matchesFollowUp = true;
		if (filterFollowUp !== "All") {
			const status = getFollowUpStatus(lead.followUpDate);
			if (filterFollowUp === "Overdue") matchesFollowUp = status?.label === "Overdue";
			else if (filterFollowUp === "Today") matchesFollowUp = status?.label === "Due Today";
			else if (filterFollowUp === "Tomorrow") matchesFollowUp = status?.label === "Tomorrow";
			else if (filterFollowUp === "ThisWeek") matchesFollowUp = status && status.days <= 7;
			else if (filterFollowUp === "None") matchesFollowUp = !lead.followUpDate;
		}
		const matchesStatus = filterStatus === "All" || lead.status === filterStatus || (filterStatus === "Quote Sended" && lead.status === "Quote Sent") || (filterStatus === "Quote Sent" && lead.status === "Quote Sended");
		return matchesSearch && matchesSource && matchesScore && matchesPlace && matchesFollowUp && matchesStatus;
	});
	const filteredArchiveLeads = archivedLeadsList.filter((lead) => {
		if (archiveSubFilter === "Dead") return lead.status === "Dead Lead";
		if (archiveSubFilter === "Fake") return lead.status === "Fake Lead";
		if (archiveSubFilter === "Converted") return lead.status === "Closed";
		return false;
	});
	const reminderLeads = activeLeads.filter((lead) => {
		const status = getFollowUpStatus(lead.followUpDate);
		return status && (status.label === "Due Today" || status.label === "Overdue");
	}).sort((a, b) => new Date(a.followUpDate) - new Date(b.followUpDate));
	const getLeadOwnerDisplayName = (lead) =>
		lead?.owner_name ||
		lead?.ownerName ||
		lead?.assignedTo ||
		allUsers?.find((u) => u.id === lead?.owner_id)?.name ||
		"Unassigned";
	const twoDaysOverdueLeads = activeLeads.filter((lead) => {
		const status = getFollowUpStatus(lead.followUpDate);
		return status && status.label === "Overdue" && status.days >= 2;
	}).sort((a, b) => new Date(a.followUpDate) - new Date(b.followUpDate));
	const twoDaysOverdueByUser = Object.entries(
		twoDaysOverdueLeads.reduce((acc, lead) => {
			const uName = getLeadOwnerDisplayName(lead);
			acc[uName] = (acc[uName] || 0) + 1;
			return acc;
		}, {})
	).sort((a, b) => b[1] - a[1]);
	const handleReportOverdueToAdmin = (targetLeads) => {
		const list = Array.isArray(targetLeads) ? targetLeads : [targetLeads];
		if (list.length === 0) return;
		const nowIso = new Date().toISOString();
		const targetIds = new Set(list.map((l) => l.id));
		setLeads((prev) =>
			prev.map((lead) => {
				if (!targetIds.has(lead.id)) return lead;
				const fStatus = getFollowUpStatus(lead.followUpDate);
				const daysText = fStatus?.days ? `${fStatus.days}d` : "2+d";
				const entry = {
					id: Date.now() + Math.floor(Math.random() * 1000),
					date: nowIso.split("T")[0],
					type: "Admin Report",
					text: `Reported to Admin: Lead overdue by ${daysText} (Follow-up was ${lead.followUpDate || "N/A"}).`,
					details: `Assigned: ${lead.ownerName || lead.assignedTo || currentUser?.name || "Staff"}`,
				};
				return {
					...lead,
					reportedToAdminAt: nowIso,
					history: [entry, ...(lead.history || [])],
				};
			})
		);
		try {
			const existing = JSON.parse(localStorage.getItem("nsdw_crm_admin_overdue_reports_v1") || "[]");
			const newEntries = list.map((l) => ({
				leadId: l.id,
				leadName: l.name,
				phone: l.phone,
				ownerName: l.ownerName || l.assignedTo || currentUser?.name || "Staff",
				followUpDate: l.followUpDate,
				reportedAt: nowIso,
			}));
			localStorage.setItem("nsdw_crm_admin_overdue_reports_v1", JSON.stringify([...newEntries, ...existing].slice(0, 200)));
		} catch {
		}
	};
	const totalActiveCount = activeLeads.length;
	const statusCounts = STATUSES.reduce((acc, curr) => {
		acc[curr.value] = scopedLeads.filter((l) => l.status === curr.value).length;
		return acc;
	}, {});
	const closedCount = statusCounts["Closed"] || 0;
	const totalValidLeads = totalActiveCount + closedCount;
	const conversionRate = totalValidLeads > 0 ? (closedCount / totalValidLeads * 100).toFixed(1) : 0;
	const sourceStats = SOURCES.map((src) => {
		const sourceLeads = scopedLeads.filter((l) => l.source === src || !l.source && src === "Other");
		const sourceActive = sourceLeads.filter(isActive);
		const sourceClosed = sourceLeads.filter((l) => l.status === "Closed");
		const totalSourceVal = sourceActive.length + sourceClosed.length;
		const sConvRate = totalSourceVal > 0 ? (sourceClosed.length / totalSourceVal * 100).toFixed(1) : 0;
		return {
			name: src,
			count: sourceLeads.length,
			activeCount: sourceActive.length,
			closed: sourceClosed.length,
			rate: sConvRate
		};
	});
	let totalCalls = 0;
	let totalWhatsAppLogs = 0;
	let totalNoteLogs = 0;
	scopedLeads.forEach((l) => {
		(l.history || []).forEach((h) => {
			if (h.type === "call") totalCalls++;
			if (h.type === "whatsapp") totalWhatsAppLogs++;
			if (h.type === "note") totalNoteLogs++;
		});
	});
	const averageScore = totalActiveCount > 0 ? Math.round(activeLeads.reduce((acc, curr) => acc + (curr.score !== void 0 ? curr.score : 50), 0) / totalActiveCount) : 0;
	const currentLead = scopedLeads.find((l) => l.id === selectedLeadId);
	const globalActivities = [];
	scopedLeads.forEach((lead) => {
		(lead.history || []).forEach((h) => {
			globalActivities.push({
				...h,
				leadName: lead.name,
				leadId: lead.id
			});
		});
	});
	const recentActivities = globalActivities.sort((a, b) => b.id - a.id).slice(0, 5);
	const resetFilters = () => {
		setFilterSearch("");
		setFilterSource("All");
		setFilterScore("All");
		setFilterPlace("All");
		setFilterFollowUp("All");
		setFilterStatus("All");
	};
	const markLeadRead = (id) => {
		setLeads((prev) =>
			prev.map((l) => (l.id === id && l.isUnread ? { ...l, isUnread: false } : l))
		);
		try {
			window.dispatchEvent(new Event("nsdw-crm-leads-updated"));
		} catch {}
	};
	const handleViewDetails = (id) => {
		markLeadRead(id);
		setSelectedLeadId(id);
		setActiveTab("lead-details");
	};
	const handlePingServer = (serverId) => {
		setPingStatus((prev) => ({
			...prev,
			[serverId]: "pinging"
		}));
		setTimeout(() => {
			const server = servers.find((s) => s.id === serverId);
			if (!server || server.status === "Offline") setPingStatus((prev) => ({
				...prev,
				[serverId]: "Timeout"
			}));
			else {
				const ms = Math.floor(Math.random() * 80) + 15;
				setPingStatus((prev) => ({
					...prev,
					[serverId]: `${ms}ms`
				}));
			}
		}, 1e3);
	};
	const handleRebootServer = (serverId) => {
		const server = servers.find((s) => s.id === serverId);
		if (!server) return;
		if (!window.confirm(`Are you sure you want to reboot server node: "${server.name}"? This will cause a temporary service disruption.`)) return;
		setServers((prev) => prev.map((s) => s.id === serverId ? {
			...s,
			status: "Offline",
			cpu: 0,
			ram: 0
		} : s));
		setHostingClients((prev) => prev.map((c) => c.serverId === serverId ? {
			...c,
			status: "Offline"
		} : c));
		setTimeout(() => {
			setServers((prev) => prev.map((s) => s.id === serverId ? {
				...s,
				status: "Online",
				cpu: 15,
				ram: 45
			} : s));
			setHostingClients((prev) => prev.map((c) => c.serverId === serverId ? {
				...c,
				status: "Online"
			} : c));
			alert(`Server ${server.name} reboot completed successfully. Host node is back online.`);
		}, 2500);
	};
	const handleDeleteServer = (serverId) => {
		if (window.confirm("Deleting this server will unassign all client hosting packages. Continue?")) {
			setServers(servers.filter((s) => s.id !== serverId));
			setHostingClients(hostingClients.map((c) => c.serverId === serverId ? {
				...c,
				serverId: "",
				status: "Offline"
			} : c));
		}
	};
	const handleServerFormSubmit = (e) => {
		e.preventDefault();
		if (editingServerId) setServers(servers.map((s) => s.id === editingServerId ? {
			...serverFormData,
			id: editingServerId
		} : s));
		else {
			const newId = `srv-${Date.now()}`;
			setServers([...servers, {
				...serverFormData,
				id: newId
			}]);
		}
		setIsServerModalOpen(false);
		setEditingServerId(null);
	};
	const handleClientFormSubmit = (e) => {
		e.preventDefault();
		const server = servers.find((s) => s.id === clientFormData.serverId);
		const updatedClient = {
			...clientFormData,
			ip: server ? server.ip : "",
			price: parseFloat(clientFormData.price)
		};
		if (editingClientId) setHostingClients(hostingClients.map((c) => c.id === editingClientId ? {
			...updatedClient,
			id: editingClientId
		} : c));
		else {
			const newId = `host-${Date.now()}`;
			setHostingClients([...hostingClients, {
				...updatedClient,
				id: newId
			}]);
		}
		setIsClientModalOpen(false);
		setEditingClientId(null);
	};
	const handleDeleteClient = (clientId) => {
		if (window.confirm("Are you sure you want to terminate this hosting service? This action is permanent.")) setHostingClients(hostingClients.filter((c) => c.id !== clientId));
	};
	const getDomainExpiryDays = (dateStr) => {
		if (!dateStr) return 0;
		const diff = new Date(dateStr) - /* @__PURE__ */ new Date();
		return Math.ceil(diff / (1e3 * 60 * 60 * 24));
	};
	const handleVoiceFormSubmit = (e) => {
		e.preventDefault();
		if (editingVoiceId) setVoices(voices.map((v) => v.id === editingVoiceId ? {
			...voiceFormData,
			id: editingVoiceId
		} : v));
		else {
			const newId = `v-${Date.now()}`;
			setVoices([...voices, {
				...voiceFormData,
				id: newId
			}]);
		}
		setIsVoiceModalOpen(false);
		setEditingVoiceId(null);
	};
	const handleDeleteVoice = (voiceId) => {
		if (window.confirm("Are you sure you want to delete this voice file?")) setVoices(voices.filter((v) => v.id !== voiceId));
	};
	const [draggedVoiceIndex, setDraggedVoiceIndex] = (0, import_react.useState)(null);
	const handleVoiceDragStart = (e, index) => {
		setDraggedVoiceIndex(index);
		e.dataTransfer.effectAllowed = "move";
	};
	const handleVoiceDragOver = (e) => {
		e.preventDefault();
	};
	const handleVoiceDrop = (e, index) => {
		e.preventDefault();
		if (draggedVoiceIndex === null || draggedVoiceIndex === index) return;
		const reordered = [...voices];
		const [draggedItem] = reordered.splice(draggedVoiceIndex, 1);
		reordered.splice(index, 0, draggedItem);
		setVoices(reordered);
		setDraggedVoiceIndex(null);
	};
	const dataURLtoBlob = (dataurl) => {
		if (!dataurl) return null;
		try {
			const arr = dataurl.split(",");
			const mime = arr[0].match(/:(.*?);/)[1];
			const bstr = atob(arr[1]);
			let n = bstr.length;
			const u8arr = new Uint8Array(n);
			while (n--) u8arr[n] = bstr.charCodeAt(n);
			return new Blob([u8arr], { type: mime });
		} catch (e) {
			console.error("Error converting dataURL to blob", e);
			return null;
		}
	};
	const getSilentAudioBlob = (fileName) => {
		return dataURLtoBlob(getSilentFallbackForFile(fileName));
	};
	const copyBlobToClipboard = async (blob) => {
		try {
			if (typeof ClipboardItem !== "undefined" && navigator.clipboard && navigator.clipboard.write) {
				await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
				console.log("Audio clip copied to clipboard successfully!");
			}
		} catch (err) {
			console.warn("Direct clipboard copy of audio blob failed, falling back to download + drag/drop method.", err);
		}
	};
	const getSafeAudioFileName = (fileName, voiceName) => {
		const name = fileName || `${voiceName}.mp3`;
		const lastDot = name.lastIndexOf(".");
		if (lastDot === -1) return `${name}.mp3`;
		const ext = name.substring(lastDot).toLowerCase();
		if (ext !== ".mp3" && ext !== ".ogg" && ext !== ".wav" && ext !== ".m4a" && ext !== ".aac" && ext !== ".webm") return name.substring(0, lastDot) + ".mp3";
		return name;
	};
	const downloadVoiceClip = (voice) => {
		try {
			let blob;
			if (voice.fileData) blob = dataURLtoBlob(voice.fileData);
			else blob = getSilentAudioBlob(voice.file);
			if (!blob) return;
			const fileUrl = URL.createObjectURL(blob);
			const tempLink = document.createElement("a");
			tempLink.href = fileUrl;
			tempLink.download = getSafeAudioFileName(voice.file, voice.name);
			document.body.appendChild(tempLink);
			tempLink.click();
			document.body.removeChild(tempLink);
			copyBlobToClipboard(blob);
			setTimeout(() => {
				URL.revokeObjectURL(fileUrl);
			}, 5e3);
		} catch (err) {
			console.error("Failed to download voice clip:", err);
		}
	};
	const registerVoiceSentState = (leadId, voice) => {
		const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		const timeStr = (/* @__PURE__ */ new Date()).toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit"
		});
		const historyEntry = {
			id: String(Date.now() + Math.random()),
			type: "whatsapp",
			date: todayStr,
			title: "Voice Message Sent",
			text: `Voice message "${voice.name}" successfully sent via WhatsApp.`
		};
		const voiceLogEntry = {
			id: String(Date.now() + Math.random()),
			voiceName: voice.name,
			sentBy: "Sales Staff",
			date: todayStr,
			time: timeStr,
			status: "Sent"
		};
		setLeads((prevLeads) => prevLeads.map((l) => {
			if (l.id === leadId) {
				const prevHistory = l.history || [];
				const prevSentVoices = l.sentVoices || [];
				const prevVoiceLogs = l.voiceLogs || [];
				return {
					...l,
					sentVoices: prevSentVoices.includes(voice.id) ? prevSentVoices : [...prevSentVoices, voice.id],
					voiceLogs: [voiceLogEntry, ...prevVoiceLogs],
					history: [historyEntry, ...prevHistory]
				};
			}
			return l;
		}));
	};
	const sendVoiceMessage = (leadId, voice) => {
		const lead = leads.find((l) => l.id === leadId);
		if (!lead) return;
		if ((lead.sentVoices || []).includes(voice.id)) {
			if (!window.confirm(`Voice message "${voice.name}" was already sent to this customer. Do you want to send it again?`)) return;
		}
		setSendingVoiceId(voice.id);
		if (isElectron && ipcRenderer) {
			let base64Data = voice.fileData;
			if (!base64Data) base64Data = getSilentFallbackForFile(voice.file);
			ipcRenderer.send("send-voice-clip", {
				base64Data,
				fileName: getSafeAudioFileName(voice.file, voice.name),
				phone: lead.phone,
				whatsappMode
			});
			registerVoiceSentState(leadId, voice);
			setSendingVoiceId(null);
		} else {
			let formattedPhone = (lead.phone || "").replace(/[^0-9]/g, "");
			if (formattedPhone.length === 10) formattedPhone = "91" + formattedPhone;
			const waUrl = `https://wa.me/${formattedPhone}`;
			window.open(waUrl, "_blank");
			setTimeout(() => {
				registerVoiceSentState(leadId, voice);
				downloadVoiceClip(voice);
				setDirectSendLead(lead);
				setDirectSendVoice(voice);
				setIsDirectSendModalOpen(true);
				setSendingVoiceId(null);
			}, 600);
		}
	};
	const handleVoiceButtonDragStart = (e, voice, leadId) => {
		let blob;
		if (voice.fileData) blob = dataURLtoBlob(voice.fileData);
		else blob = getSilentAudioBlob(voice.file);
		if (!blob) return;
		try {
			const safeName = getSafeAudioFileName(voice.file, voice.name);
			const file = new File([blob], safeName, { type: blob.type || "audio/mpeg" });
			e.dataTransfer.items.add(file);
			e.dataTransfer.effectAllowed = "copy";
		} catch (err) {
			console.error("Failed to add file to dataTransfer:", err);
		}
		try {
			const fileUrl = URL.createObjectURL(blob);
			const safeName = getSafeAudioFileName(voice.file, voice.name);
			const downloadData = `${blob.type || "audio/mpeg"}:${safeName}:${fileUrl}`;
			e.dataTransfer.setData("DownloadURL", downloadData);
			setTimeout(() => {
				URL.revokeObjectURL(fileUrl);
			}, 1e4);
		} catch (err) {
			console.error("Failed to set DownloadURL dataTransfer:", err);
		}
		e.dataTransfer.setData("text/plain", JSON.stringify({
			voiceId: voice.id,
			leadId
		}));
	};
	const handleVoiceButtonDragEnd = (e, voice, leadId) => {
		registerVoiceSentState(leadId, voice);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "app-layout",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "mobile-header",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "brand",
				style: { margin: 0 },
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "brand-icon",
					style: {
						width: "32px",
						height: "32px"
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Target, { size: 18 })
				}), "Lead Pro 2.0"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "btn-icon",
				onClick: () => setMobileMenuOpen(!mobileMenuOpen),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Menu, { size: 24 })
			})]
		}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			className: `sidebar ${mobileMenuOpen ? "mobile-open" : ""}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "brand",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "brand-icon",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Target, { size: 24 })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "Lead Pro" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						style: {
							fontSize: "0.65rem",
							letterSpacing: "1px",
							textTransform: "uppercase",
							color: "#60a5fa",
							fontWeight: 600
						},
						children: "CRM Enterprise"
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				className: "nav-menu",
				children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					className: `nav-item ${activeTab === "dashboard" ? "active" : ""}`,
					onClick: () => {
						setActiveTab("dashboard");
						setMobileMenuOpen(false);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.LayoutDashboard, { size: 20 }), "Dashboard"]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					className: `nav-item ${activeTab === "leads" ? "active" : ""}`,
					onClick: () => {
						setActiveTab("leads");
						setMobileMenuOpen(false);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Users, { size: 20 }), "Active Leads"]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					className: `nav-item ${activeTab === "2d-overdue" ? "active" : ""}`,
					onClick: () => {
						setActiveTab("2d-overdue");
						setMobileMenuOpen(false);
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertTriangle, {
							size: 20,
							style: {
								color: twoDaysOverdueLeads.length > 0
									? "#ef4444"
									: reminderLeads.length > 0
										? "#f59e0b"
										: void 0
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Overdue Alerts" }),
						reminderLeads.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "archive-badge-sidebar",
							style: {
								background: twoDaysOverdueLeads.length > 0 ? "#dc2626" : "#d97706",
								color: "#fff"
							},
							children: reminderLeads.length
						})
					]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					className: `nav-item ${activeTab === "agenda" ? "active" : ""}`,
					onClick: () => {
						setActiveTab("agenda");
						setMobileMenuOpen(false);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Calendar, { size: 20 }), "Agenda Calendar"]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					className: `nav-item ${activeTab === "tasks" ? "active" : ""}`,
					onClick: () => {
						setActiveTab("tasks");
						setMobileMenuOpen(false);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckSquare, { size: 20 }), "Activity Tasks"]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					className: `nav-item ${activeTab === "analytics" ? "active" : ""}`,
					onClick: () => {
						setActiveTab("analytics");
						setMobileMenuOpen(false);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.BarChart3, { size: 20 }), "Reports & Analytics"]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					className: `nav-item ${activeTab === "team-performance" ? "active" : ""}`,
					onClick: () => {
						setActiveTab("team-performance");
						setMobileMenuOpen(false);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Award, { size: 20 }), isCrmAdmin ? "Team Performance" : "My Performance"]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					className: `nav-item ${activeTab === "telecalling-control" ? "active" : ""}`,
					onClick: () => {
						setActiveTab("telecalling-control");
						setMobileMenuOpen(false);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneCall, { size: 20 }), "Telecalling Control"]
				}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					className: `nav-item ${activeTab === "archive" ? "active" : ""}`,
					onClick: () => {
						setActiveTab("archive");
						setMobileMenuOpen(false);
					},
					children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Archive, { size: 20 }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Archive" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "archive-badge-sidebar",
						children: archiveCount
					})
					]
				}),
					selectedLeadId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						className: `nav-item ${activeTab === "lead-details" ? "active" : ""}`,
						onClick: () => {
							setActiveTab("lead-details");
							setMobileMenuOpen(false);
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { size: 20 }), "Lead Details"]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						style: {
							flex: 1,
							minHeight: "1rem"
						}
					}),
					isCrmAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						className: `nav-item ${activeTab === "settings" ? "active" : ""}`,
						onClick: () => {
							setActiveTab("settings");
							setMobileMenuOpen(false);
						},
						style: {
							marginTop: "auto",
							cursor: "pointer"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Settings, { size: 20 }), "Settings"]
					}),
					onLogout && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						className: "nav-item",
						onClick: () => {
							setMobileMenuOpen(false);
							onLogout();
						},
						title: currentUser?.email ? `Signed in as ${currentUser.email}` : "Sign Out",
						style: {
							cursor: "pointer",
							color: "#f87171"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.LogOut, { size: 20 }), "Sign Out"]
					})
				]
			})]
		}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "main-content",
			children: [
					myUnreadLeadAlerts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							justifyContent: "space-between",
							gap: "0.75rem",
							marginBottom: "1rem",
							padding: "0.8rem 1rem",
							borderRadius: "12px",
							background: "linear-gradient(135deg, #eff6ff, #eef2ff)",
							border: "1px solid #93c5fd",
							boxShadow: "0 4px 12px rgba(37, 99, 235, 0.1)"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: { display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.82rem", color: "#1e3a8a", fontWeight: 700 },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Bell, { size: 18, color: "#2563eb" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										children: [
											"New Leads Alert: Admin assigned ",
											myUnreadLeadAlerts.reduce((sum, a) => sum + (Number(a.count) || 0), 0),
											" new lead(s) to your CRM (",
											myUnreadLeadAlerts.flatMap((a) => a.phones || []).slice(0, 4).join(", "),
											myUnreadLeadAlerts.flatMap((a) => a.phones || []).length > 4 ? "..." : "",
											")"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: { display: "flex", alignItems: "center", gap: "0.5rem" },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setActiveTab("leads");
											handleDismissLeadAlerts();
										},
										style: {
											padding: "0.35rem 0.75rem",
											borderRadius: "8px",
											background: "#2563eb",
											color: "#ffffff",
											border: "none",
											fontSize: "0.75rem",
											fontWeight: 700,
											cursor: "pointer"
										},
										children: "View Active Leads"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: handleDismissLeadAlerts,
										style: {
											padding: "0.35rem 0.65rem",
											borderRadius: "8px",
											background: "#ffffff",
											color: "#475569",
											border: "1px solid #cbd5e1",
											fontSize: "0.75rem",
											fontWeight: 700,
											cursor: "pointer"
										},
										children: "Dismiss"
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							justifyContent: "space-between",
							gap: "0.75rem",
							marginBottom: "1rem",
							padding: "0.65rem 1rem",
							borderRadius: "12px",
							background: "#ffffff",
							border: "1px solid #e2e8f0",
							boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: { display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", fontWeight: 700, color: "#1e293b" },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										style: {
											padding: "0.2rem 0.55rem",
											borderRadius: "999px",
											background: isCrmAdmin ? "#ede9fe" : "#dbeafe",
											color: isCrmAdmin ? "#6d28d9" : "#1d4ed8",
											fontSize: "0.7rem",
											fontWeight: 800
										},
										children: isCrmAdmin ? "ADMIN MONITOR" : "MY CRM WORKSPACE"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										children: [currentUser?.name || "Owner / Admin", " (", currentUser?.erpRole || currentUser?.role || "Admin", ")"]
									})
								]
							}),
							isCrmAdmin && (() => {
								const staffList = allUsers.length > 0
									? allUsers
									: [{ id: currentUser?.id || "user-admin-1", name: currentUser?.name || "Owner / Admin", role: "Admin" }];
								const selectedStaffObj = staffList.find((u) => u.id === adminStaffFilter);
								const q = staffSearchQuery.trim().toLowerCase();
								const filteredStaff = q
									? staffList.filter((u) =>
										(u.name || "").toLowerCase().includes(q) ||
										(u.role || "").toLowerCase().includes(q)
									)
									: staffList;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: { position: "relative", display: "flex", alignItems: "center", gap: "0.5rem" },
									children: [
										adminStaffFilter !== "ALL" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setAdminStaffFilter("ALL");
												setStaffPickerOpen(false);
											},
											style: {
												padding: "0.4rem 0.7rem",
												borderRadius: "8px",
												border: "1px solid #cbd5e1",
												background: "#f8fafc",
												color: "#475569",
												fontSize: "0.75rem",
												fontWeight: 700,
												cursor: "pointer"
											},
											children: "Reset"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setStaffPickerOpen((o) => !o),
											style: {
												display: "flex",
												alignItems: "center",
												justifyContent: "space-between",
												gap: "0.65rem",
												minWidth: "240px",
												padding: "0.45rem 0.85rem",
												borderRadius: "9px",
												border: "1px solid #4361ee",
												background: "#eef2ff",
												color: "#1e3a8a",
												fontSize: "0.8rem",
												fontWeight: 800,
												cursor: "pointer"
											},
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													children: adminStaffFilter === "ALL"
														? `All Staff (${leads.length} leads · ${staffList.length} users)`
														: `${selectedStaffObj?.name || "Staff"} (${leads.filter((l) => (l.owner_id || "") === adminStaffFilter).length} leads)`
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ChevronDown, { size: 15 })
											]
										}),
										staffPickerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												position: "absolute",
												top: "calc(100% + 6px)",
												right: 0,
												width: "290px",
												background: "#ffffff",
												border: "1px solid #cbd5e1",
												borderRadius: "12px",
												boxShadow: "0 14px 35px rgba(15, 23, 42, 0.16)",
												zIndex: 999,
												overflow: "hidden"
											},
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: { padding: "0.55rem", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														autoFocus: true,
														value: staffSearchQuery,
														onChange: (e) => setStaffSearchQuery(e.target.value),
														placeholder: "Search staff by name or role...",
														style: {
															width: "100%",
															padding: "0.45rem 0.65rem",
															borderRadius: "8px",
															border: "1px solid #cbd5e1",
															fontSize: "0.78rem",
															outline: "none",
															color: "#0f172a",
															background: "#ffffff"
														}
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: { maxHeight: "260px", overflowY: "auto", padding: "0.35rem" },
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																setAdminStaffFilter("ALL");
																setStaffPickerOpen(false);
																setStaffSearchQuery("");
															},
															style: {
																width: "100%",
																display: "flex",
																alignItems: "center",
																justifyContent: "space-between",
																padding: "0.5rem 0.65rem",
																borderRadius: "8px",
																border: "none",
																background: adminStaffFilter === "ALL" ? "#4361ee" : "transparent",
																color: adminStaffFilter === "ALL" ? "#ffffff" : "#0f172a",
																fontSize: "0.78rem",
																fontWeight: 700,
																cursor: "pointer",
																textAlign: "left"
															},
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "All Staff (Monitor Everyone)" }),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontFamily: "monospace" }, children: leads.length })
															]
														}),
														filteredStaff.map((u) => {
															const count = leads.filter((l) => (l.owner_id || "") === u.id).length;
															const active = adminStaffFilter === u.id;
															return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => {
																	setAdminStaffFilter(u.id);
																	setStaffPickerOpen(false);
																	setStaffSearchQuery("");
																},
																style: {
																	width: "100%",
																	display: "flex",
																	alignItems: "center",
																	justifyContent: "space-between",
																	padding: "0.5rem 0.65rem",
																	borderRadius: "8px",
																	border: "none",
																	background: active ? "#4361ee" : "transparent",
																	color: active ? "#ffffff" : "#0f172a",
																	fontSize: "0.78rem",
																	fontWeight: 600,
																	cursor: "pointer",
																	textAlign: "left"
																},
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		style: { display: "flex", alignItems: "center", gap: "0.4rem" },
																		children: [
																			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontWeight: 700 }, children: u.name }),
																			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				style: { fontSize: "0.68rem", opacity: 0.75 },
																				children: `(${u.role})`
																			})
																		]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontFamily: "monospace", fontWeight: 700 }, children: count })
																]
															}, u.id);
														}),
														filteredStaff.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															style: { padding: "0.75rem", textAlign: "center", fontSize: "0.75rem", color: "#64748b" },
															children: "No matching staff found."
														})
													]
												})
											]
										})
									]
								});
							})()
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "page-header",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "page-title",
					children: [
						activeTab === "dashboard" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "CRM Dashboard 👋" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Track your sales pipeline, revenue forecasting, follow-ups, and daily reminder alerts." })] }),
						activeTab === "leads" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Active Leads CRM" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Manage, search, and drill down on potential active customers." })] }),
						activeTab === "2d-overdue" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Smart Overdue Alert System 🚨" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Automated 12-hour overdue monitoring, staff-wise escalation, and notification history." })] }),
						activeTab === "agenda" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Agenda Calendar" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "View monthly schedule, lead follow-ups, tasks, and custom agenda events." })] }),
						activeTab === "deals" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Deals & Sales Pipeline 💼" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Manage opportunity stages, sales forecasting, win rates, and close deals." })] }),
						activeTab === "contacts" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "CRM Contacts & Accounts 👥" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Maintain complete directory of clients, key decision-makers, and organizations." })] }),
						activeTab === "tasks" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Tasks & Activity Calendar 🗓️" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Schedule client follow-ups, priority calls, demos, and track daily tasks." })] }),
						activeTab === "quotations" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Quotations & Invoicing 📄" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Build itemized commercial proposals, apply discounts, and generate print-ready PDFs." })] }),
						activeTab === "automations" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Workflow Playbooks & Automations ⚡" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Automate lead scoring alerts, follow-up scheduling, and deal stage transitions." })] }),
						activeTab === "archive" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "CRM Archive" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Browse archived, dead, fake, and converted customer accounts." })] }),
						activeTab === "analytics" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Reports & Analytics" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Gain insights on conversion rates, source statistics, and activities." })] }),
						activeTab === "team-performance" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: isCrmAdmin ? "CRM Team Performance & Reporting" : "My CRM Performance" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Track individual & team lead conversion, calls, WhatsApp outreach, follow-up discipline, and activities." })] }),
						activeTab === "telecalling-control" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Telecalling Control Panel" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Live employee call progress, follow-ups pending, overdue tasks, and unread lead monitoring." })] }),
						activeTab === "hosting" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Web Hosting Client Manager" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Track server health, hosting packages, domains, and resource utilisation." })] }),
						activeTab === "voices" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Voice Message Center 🎙️" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Manage pre-recorded voice files and messaging configurations." })] }),
						activeTab === "lead-details" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Customer Profile Details" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "View history, log interactions, and schedule future follow-ups." })] }),
						isCrmAdmin && activeTab === "settings" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "System & App Settings ⚙️" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Configure WhatsApp integration mode, system defaults, data backup & restore." })] })
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "header-actions",
					children: [
						activeTab === "voices" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								gap: "0.75rem"
							},
							children: [voices.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "btn",
								onClick: handleDeleteAllVoices,
								style: {
									background: "rgba(239, 68, 68, 0.15)",
									color: "#f87171",
									border: "1px solid rgba(239, 68, 68, 0.3)",
									cursor: "pointer",
									display: "flex",
									alignItems: "center",
									gap: "0.5rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 16 }), " Delete All Voice Records"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "btn btn-primary",
								onClick: () => {
									setVoiceFormData({
										name: "",
										file: "",
										fileData: "",
										active: true,
										description: ""
									});
									setEditingVoiceId(null);
									setIsVoiceModalOpen(true);
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 16 }), " New Voice File"]
							})]
						}),
						activeTab === "leads" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: { position: "relative" },
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Search, {
								size: 18,
								style: {
									position: "absolute",
									left: "12px",
									top: "12px",
									color: "var(--text-muted)"
								}
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								placeholder: "Search name, phone, place...",
								className: "form-control search-input-field",
								value: filterSearch,
								onChange: (e) => setFilterSearch(e.target.value)
							})]
						}),
						activeTab === "hosting" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								gap: "0.75rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "btn btn-secondary",
								onClick: () => {
									setServerFormData({
										name: "",
										ip: "",
										region: "",
										status: "Online",
										cpu: 15,
										ram: 25,
										disk: 10,
										bandwidth: "0 TB / 10 TB",
										uptime: "100.00%"
									});
									setEditingServerId(null);
									setIsServerModalOpen(true);
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 16 }), " Server Node"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "btn btn-primary",
								onClick: () => {
									setClientFormData({
										clientName: "",
										domain: "",
										serverId: servers[0]?.id || "",
										packageType: "Shared Basic",
										price: 10,
										billingCycle: "Monthly",
										status: "Online",
										registrationDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
										expiryDate: new Date(Date.now() + 720 * 60 * 60 * 1e3).toISOString().split("T")[0]
									});
									setEditingClientId(null);
									setIsClientModalOpen(true);
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 16 }), " Hosting Client"]
							})]
						}),


						activeTab === "deals" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "btn btn-primary",
							onClick: () => setIsDealModalOpen(true),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " New Deal"]
						}),
						activeTab === "contacts" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "btn btn-primary",
							onClick: () => setIsContactModalOpen(true),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " New Contact"]
						}),
						activeTab === "tasks" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "btn btn-primary",
							onClick: () => setIsTaskModalOpen(true),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " New Task"]
						}),
						activeTab === "quotations" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "btn btn-primary",
							onClick: () => setIsQuoteModalOpen(true),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " New Quote"]
						}),
						activeTab === "automations" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "btn btn-primary",
							onClick: () => setIsAutoModalOpen(true),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " New Rule"]
						}),
						(activeTab === "leads" || activeTab === "dashboard" || activeTab === "archive") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "btn btn-primary",
							onClick: () => openModal(),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { size: 18 }), " New Lead"]
						}),
						isElectron && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								gap: "0.5rem",
								alignItems: "center"
							},
							children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: `btn ${whatsappMode === "side-panel" ? "btn-primary" : "btn-secondary"}`,
								onClick: () => {
									if (whatsappMode === "side-panel") setWhatsappMode("hidden");
									else setWhatsappMode("side-panel");
								},
								title: "Toggle WhatsApp Sidebar",
								style: {
									display: "flex",
									alignItems: "center",
									gap: "0.5rem",
									padding: "0.6rem 0.8rem",
									fontSize: "0.85rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageSquare, { size: 16 }), whatsappMode === "side-panel" ? "Hide WhatsApp" : "Show WhatsApp"]
							}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: `btn ${whatsappMode === "separate-window" ? "btn-primary" : "btn-secondary"}`,
								onClick: () => {
									if (whatsappMode === "separate-window") ipcRenderer.send("focus-whatsapp-window");
									else {
										setWhatsappMode("separate-window");
										ipcRenderer.send("open-whatsapp-window");
									}
								},
								title: "Open WhatsApp in Separate Window",
								style: {
									display: "flex",
									alignItems: "center",
									gap: "0.5rem",
									padding: "0.6rem 0.8rem",
									fontSize: "0.85rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ExternalLink, { size: 16 }), whatsappMode === "separate-window" ? "WhatsApp Window (Open)" : "WhatsApp Web Window"]
							}),
								whatsappStatusText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: {
										background: "rgba(16, 185, 129, 0.1)",
										color: "#34d399",
										padding: "6px 12px",
										borderRadius: "12px",
										fontSize: "0.75rem",
										fontWeight: 600,
										whiteSpace: "nowrap"
									},
									children: whatsappStatusText
								})
							]
						})
					]
				})]
			}),
				activeTab === "dashboard" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "dashboard-view-container",
					children: [
						twoDaysOverdueLeads.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card",
							style: {
								marginBottom: "1rem",
								padding: "0.9rem 1.2rem",
								border: "1px solid rgba(220, 38, 38, 0.45)",
								background: "rgba(220, 38, 38, 0.1)",
								display: "flex",
								flexWrap: "wrap",
								alignItems: "center",
								justifyContent: "space-between",
								gap: "0.75rem"
							},
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: { display: "flex", alignItems: "center", gap: "0.6rem", color: "#dc2626", fontWeight: 700, fontSize: "0.9rem" },
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertTriangle, { size: 18 }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											children: `${twoDaysOverdueLeads.length} Lead(s) Overdue 2+ Days — Admin Alert (${twoDaysOverdueByUser.map(([u, c]) => `${u}: ${c}`).join(", ")})`
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "btn",
									onClick: () => setActiveTab("2d-overdue"),
									style: { background: "#dc2626", color: "#fff", padding: "0.45rem 0.9rem", fontSize: "0.8rem", fontWeight: 700 },
									children: "Open 2+ Days Overdue Tab"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "stats-grid",
						children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card stat-box",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "stat-content",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Active CRM Leads" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "value",
									children: totalActiveCount
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "stat-icon-wrapper",
								style: {
									background: "rgba(59, 130, 246, 0.1)",
									color: "#60a5fa"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Users, { size: 24 })
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card stat-box",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "stat-content",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Follow-ups (Today/Overdue)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "value",
									children: reminderLeads.length
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "stat-icon-wrapper",
								style: {
									background: "rgba(245, 158, 11, 0.1)",
									color: "#fbbf24"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Calendar, { size: 24 })
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card stat-box",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "stat-content",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Conversion Rate" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "value",
									children: [conversionRate, "%"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "stat-icon-wrapper",
								style: {
									background: "rgba(16, 185, 129, 0.1)",
									color: "#34d399"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.TrendingUp, { size: 24 })
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card stat-box",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "stat-content",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Avg Lead Score" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "value",
									children: averageScore
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "stat-icon-wrapper",
								style: {
									background: "rgba(139, 92, 246, 0.1)",
									color: "#a78bfa"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Target, { size: 24 })
							})]
						})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "dashboard-grid",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card section-card",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "section-title-wrapper",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Calendar, {
									className: "title-icon text-warning",
									size: 20
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Daily Follow-up Reminders" })]
							}), reminderLeads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "empty-state",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckSquare, {
									size: 36,
									color: "var(--success)",
									style: { marginBottom: "1rem" }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Great job! No due or overdue follow-ups for today." })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "reminder-list",
								children: reminderLeads.map((lead) => {
									const fStatus = getFollowUpStatus(lead.followUpDate);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `reminder-item ${fStatus?.label === "Overdue" ? "overdue-alert" : ""}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "reminder-lead-info",
											onClick: () => openActivityModal(lead),
											style: {
												cursor: "pointer",
												flex: 1
											},
											title: "Click client to update activity, call logs & status",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
												style: {
													display: "flex",
													alignItems: "center",
													gap: "0.5rem",
													flexWrap: "wrap"
												},
												children: [lead.name, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "badge",
													style: {
														fontSize: "0.7rem",
														background: "rgba(59, 130, 246, 0.12)",
														color: "#2563eb",
														padding: "2px 8px",
														borderRadius: "8px",
														fontWeight: "normal",
														cursor: "pointer"
													},
													children: "⚡ Click to Update Activity"
												}), (() => {
													const matchedEst = findEstByPhone(lead.phone);
													if (!onOpenEstimationByPhone) return null;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: (e) => {
															e.stopPropagation();
															onOpenEstimationByPhone(lead.phone || "", lead.name || "");
														},
														title: matchedEst ? `Open Estimation ${matchedEst.estNo} (verified by phone)` : "Create Estimation for this lead",
														style: {
															fontSize: "0.7rem",
															background: matchedEst ? "#f0fdf4" : "#eef2ff",
															color: matchedEst ? "#15803d" : "#4338ca",
															border: matchedEst ? "1px solid #86efac" : "1px solid #c7d2fe",
															padding: "2px 8px",
															borderRadius: "8px",
															fontWeight: 700,
															cursor: "pointer"
														},
														children: matchedEst ? `📄 ${matchedEst.estNo} · ₹${Number(matchedEst.grandTotal || 0).toLocaleString("en-IN")}` : "+ Est"
													});
												})(), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: (e) => {
														e.stopPropagation();
														openModal(lead);
													},
													title: "Edit Lead Details",
													style: {
														display: "inline-flex",
														alignItems: "center",
														gap: "4px",
														fontSize: "0.7rem",
														background: "#fffbeb",
														color: "#b45309",
														border: "1px solid #fde68a",
														padding: "2px 8px",
														borderRadius: "8px",
														fontWeight: 700,
														cursor: "pointer"
													},
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 11 }), " Edit"]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "reminder-meta",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Phone, { size: 12 }),
														" ",
														lead.phone
													]
												}), lead.place && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													children: [
														"• ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { size: 12 }),
														" ",
														lead.place
													]
												}), (lead.startDate || lead.date) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													children: [
														"• Start: ",
														lead.startDate || lead.date
													]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "reminder-actions-wrapper",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "flex",
													alignItems: "center",
													gap: "0.4rem"
												},
												onClick: (e) => e.stopPropagation(),
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														style: {
															fontSize: "0.76rem",
															fontWeight: 600,
															color: "var(--text-muted)",
															whiteSpace: "nowrap"
														},
														children: (lead.followUpStage || 0) >= 7
															? "Final Follow-up Completed"
															: lead.followUpStage === 6
																? "Final Follow-up:"
																: [
																	"Follow-up ",
																	lead.followUpStage !== void 0 ? lead.followUpStage + 1 : 1,
																	":"
																]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "date",
														value: lead.followUpDate || "",
														onChange: (e) => rescheduleFollowUp(lead.id, e.target.value),
														title: "Click to edit follow-up date directly",
														style: {
															padding: "3px 7px",
															fontSize: "0.78rem",
															borderRadius: "6px",
															border: "1px solid var(--border)",
															background: "#ffffff",
															color: "#0f172a",
															cursor: "pointer"
														}
													})
												]
											}), fStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "reminder-badge",
												style: {
													backgroundColor: fStatus.bg,
													color: fStatus.color,
													border: fStatus.border || "none",
													cursor: "pointer"
												},
												onClick: () => openActivityModal(lead),
												title: "Click to update follow-up activity",
												children: fStatus.label === "Overdue" ? `Overdue (${fStatus.days}d)` : "Due Today"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "reminder-buttons",
												children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
													href: `tel:${lead.phone}`,
													className: "btn-icon reminder-btn",
													title: "Call Lead",
													onClick: (e) => e.stopPropagation(),
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneCall, { size: 16 })
												}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
													href: `https://wa.me/${(lead.phone || "").replace(/[^0-9]/g, "")}`,
													target: "_blank",
													rel: "noreferrer",
													className: "btn-icon reminder-btn",
													title: "Send WhatsApp Message",
													style: { color: "#16a34a" },
													onClick: (e) => e.stopPropagation(),
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageSquare, { size: 16 })
												}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon reminder-btn",
													onClick: (e) => {
														e.stopPropagation();
														advanceFollowUp(lead);
													},
													title: "1-Click Auto Fix & Advance Follow-up Date",
													style: { color: "var(--success)" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle2, { size: 16 })
												}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon reminder-btn",
													onClick: (e) => {
														e.stopPropagation();
														openModal(lead);
													},
													title: "Edit Lead Details",
													style: { color: "var(--warning)" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 16 })
												}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon reminder-btn",
													onClick: (e) => {
														e.stopPropagation();
														handleViewDetails(lead.id);
													},
													title: "Open Profile Details",
													style: { color: "var(--primary)" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { size: 16 })
												})
												]
											})]
										})]
									}, lead.id);
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card section-card",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "section-title-wrapper",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Activity, {
									className: "title-icon text-accent",
									size: 20
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Recent CRM Activities" })]
							}), recentActivities.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "empty-state",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "No recent actions logged yet. Go to lead profile to add logs." })
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "global-timeline",
								children: recentActivities.map((act) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("div", {
									className: "timeline-item",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `timeline-badge-icon ${act.type}`,
										children: [
											act.type === "call" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneCall, { size: 12 }),
											act.type === "whatsapp" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 12 }),
											act.type === "note" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 12 }),
											act.type === "system" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Activity, { size: 12 })
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "timeline-body",
										children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "timeline-title-row",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												onClick: () => handleViewDetails(act.leadId),
												className: "lead-link",
												children: act.leadName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "flex",
													alignItems: "center",
													gap: "0.5rem"
												},
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "timeline-date",
													children: act.date
												}), act.type !== "system" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														display: "flex",
														gap: "0.25rem"
													},
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														className: "btn-icon",
														style: {
															padding: "2px",
															color: "var(--text-muted)"
														},
														onClick: () => handleDashboardEditActivity(act),
														title: "Edit Activity",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 12 })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														className: "btn-icon",
														style: {
															padding: "2px",
															color: "var(--danger)"
														},
														onClick: () => handleDashboardDeleteActivity(act),
														title: "Delete Activity",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 12 })
													})]
												})]
											})]
										}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "timeline-text",
											children: act.title || act.text
										}),
											act.title && act.text && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "timeline-subtext",
												children: act.text
											})
										]
									})]
								}, act.id))
							})]
						})]
					})]
				}),
				activeTab === "leads" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "leads-view-container",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card filter-panel",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "filter-panel-header",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									alignItems: "center",
									gap: "0.5rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Filter, { size: 18 }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Advanced Filter Panel" })]
							}), (filterSource !== "All" || filterScore !== "All" || filterPlace !== "All" || filterFollowUp !== "All" || filterStatus !== "All" || filterSearch !== "") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "btn btn-text-clear",
								onClick: resetFilters,
								children: "Clear Filters"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "filter-grid",
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								style: { marginBottom: 0 },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Lead Source" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control filter-control",
									value: filterSource,
									onChange: (e) => setFilterSource(e.target.value),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "All",
										children: "All Sources"
									}), SOURCES.map((src) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
										value: src,
										children: src
									}, src))]
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								style: { marginBottom: 0 },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Lead Score Category" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control filter-control",
									value: filterScore,
									onChange: (e) => setFilterScore(e.target.value),
									children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "All",
										children: "All Scores"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Very Hot",
										children: "Very Hot (>=90)"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Hot",
										children: "Hot (70-89)"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Warm",
										children: "Warm (40-69)"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Cold",
										children: "Cold (20-39)"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Very Cold",
										children: "Very Cold (<20)"
									})
									]
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								style: { marginBottom: 0 },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Place / Location" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									className: "form-control filter-control",
									value: filterPlace,
									onChange: (e) => setFilterPlace(e.target.value),
									children: uniquePlaces.map((place) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
										value: place,
										children: place === "All" ? "All Locations" : place
									}, place))
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								style: { marginBottom: 0 },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Follow-up Status" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control filter-control",
									value: filterFollowUp,
									onChange: (e) => setFilterFollowUp(e.target.value),
									children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "All",
										children: "All Dates"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Overdue",
										children: "Overdue Follow-ups"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Today",
										children: "Due Today"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Tomorrow",
										children: "Tomorrow"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ThisWeek",
										children: "This Week"
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "None",
										children: "No Follow-up Date"
									})
									]
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								style: { marginBottom: 0 },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Pipeline Status" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control filter-control",
									value: filterStatus,
									onChange: (e) => setFilterStatus(e.target.value),
									children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "All",
										children: "All Statuses"
									}),
										STATUSES.filter((s) => s.value !== "Closed" && s.value !== "Dead Lead" && s.value !== "Fake Lead").map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
											value: s.value,
											children: s.value
										}, s.value))
									]
								})]
							})
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card table-container",
						style: { padding: "0.5rem" },
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "desktop-table-view",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "modern-table",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Lead Info" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Contact Details" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Source" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "inline-flex",
													alignItems: "center",
													gap: "0.5rem"
												},
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Status" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: filterStatus,
													onChange: (e) => setFilterStatus(e.target.value),
													onClick: (e) => e.stopPropagation(),
													title: "Filter by status",
													style: {
														fontSize: "0.72rem",
														fontWeight: "500",
														textTransform: "none",
														letterSpacing: "normal",
														padding: "0.2rem 0.5rem",
														borderRadius: "6px",
														background: filterStatus !== "All" ? "rgba(59, 130, 246, 0.25)" : "rgba(255, 255, 255, 0.08)",
														border: filterStatus !== "All" ? "1px solid #3b82f6" : "1px solid rgba(255, 255, 255, 0.18)",
														color: filterStatus !== "All" ? "#93c5fd" : "var(--text-muted)",
														cursor: "pointer",
														outline: "none"
													},
													children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "All",
														style: { background: "var(--bg-main)", color: "white" },
														children: "All"
													}),
														STATUSES.filter((s) => s.value !== "Closed" && s.value !== "Dead Lead" && s.value !== "Fake Lead").map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
															value: s.value,
															style: { background: "var(--bg-main)", color: "white" },
															children: s.value
														}, s.value))
													]
												})
												]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Dates" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											style: { textAlign: "right" },
											children: "Actions"
										})
										]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									children: filteredActiveLeads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											colSpan: "6",
											style: {
												textAlign: "center",
												padding: "3rem",
												color: "var(--text-muted)"
											},
											children: "No active leads match the filters. Click \"New Lead\" to add one."
										})
									}) : filteredActiveLeads.map((lead) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("tr", {
										children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "user-info",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "avatar",
													children: lead.name.substring(0, 2).toUpperCase()
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "user-details",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														style: {
															display: "flex",
															alignItems: "center",
															gap: "0.5rem",
															flexWrap: "wrap"
														},
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
															className: "lead-link-name",
															onClick: () => {
																markLeadRead(lead.id);
																openModal(lead);
															},
															children: lead.name
														}), lead.isUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															style: {
																fontSize: "0.68rem",
																background: "#fee2e2",
																color: "#b91c1c",
																border: "1px solid #fca5a5",
																padding: "2px 8px",
																borderRadius: "999px",
																fontWeight: 800,
																letterSpacing: "0.03em"
															},
															children: "UNREAD"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "badge",
															onClick: () => {
																markLeadRead(lead.id);
																openActivityModal(lead);
															},
															style: {
																fontSize: "0.72rem",
																background: "#dbeafe",
																color: "#1d4ed8",
																border: "1px solid #93c5fd",
																padding: "3px 9px",
																borderRadius: "8px",
																fontWeight: 600,
																cursor: "pointer"
															},
															title: "Click to update lead activity & status",
															children: "⚡ Click to Update Activity"
														}), (() => {
															const matchedEst = findEstByPhone(lead.phone);
															if (!onOpenEstimationByPhone) return null;
															return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																onClick: (e) => {
																	e.stopPropagation();
																	onOpenEstimationByPhone(lead.phone || "", lead.name || "");
																},
																title: matchedEst ? `Open Estimation ${matchedEst.estNo} (verified by phone)` : "Create Estimation for this lead",
																style: {
																	fontSize: "0.72rem",
																	background: matchedEst ? "#f0fdf4" : "#eef2ff",
																	color: matchedEst ? "#15803d" : "#4338ca",
																	border: matchedEst ? "1px solid #86efac" : "1px solid #c7d2fe",
																	padding: "3px 9px",
																	borderRadius: "8px",
																	fontWeight: 700,
																	cursor: "pointer"
																},
																children: matchedEst ? `📄 ${matchedEst.estNo} · ₹${Number(matchedEst.grandTotal || 0).toLocaleString("en-IN")}` : "+ Create Est"
															});
														})()]
													})]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "user-details",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														display: "flex",
														alignItems: "center",
														gap: "0.5rem",
														marginBottom: "0.2rem"
													},
													children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Phone, {
														size: 14,
														color: "var(--text-muted)"
													}),
														" ",
														lead.phone
													]
												}), lead.place && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														display: "flex",
														alignItems: "center",
														gap: "0.5rem",
														color: "var(--text-muted)",
														fontSize: "0.8rem"
													},
													children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { size: 12 }),
														" ",
														lead.place
													]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "source-tag",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, {
													size: 12,
													style: { marginRight: "4px" }
												}), lead.source || "Google"]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												className: `status-badge ${getStatusColor(lead.status)}`,
												value: lead.status,
												onChange: (e) => updateStatus(lead.id, e.target.value),
												style: {
													cursor: "pointer",
													outline: "none",
													appearance: "none",
													paddingRight: "1.5rem",
													backgroundImage: `url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2214%22%20height%3D%2214%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22currentColor%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E")`,
													backgroundRepeat: "no-repeat",
													backgroundPosition: "right 0.5rem center"
												},
												children: STATUSES.map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
													value: s.value,
													style: {
														background: "var(--bg-main)",
														color: "white"
													},
													children: s.value
												}, s.value))
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "user-details",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														marginBottom: "0.2rem",
														color: "var(--text-muted)"
													},
													children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Start:" }),
														" ",
														lead.startDate || lead.date
													]
												}), lead.followUpDate && (() => {
													const status = getFollowUpStatus(lead.followUpDate);
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														style: {
															display: "flex",
															flexDirection: "column",
															gap: "0.35rem",
															marginTop: "0.25rem"
														},
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															style: {
																display: "flex",
																alignItems: "center",
																gap: "0.4rem"
															},
															children: (lead.followUpStage || 0) >= 7 ? (
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	style: {
																		backgroundColor: "#dcfce7",
																		color: "#166534",
																		border: "1px solid #86efac",
																		padding: "3px 8px",
																		borderRadius: "6px",
																		fontSize: "0.75rem",
																		fontWeight: "700"
																	},
																	children: "✓ Final Follow-up Completed"
																})
															) : [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
																style: {
																	color: "var(--text-muted)",
																	fontSize: "0.8rem",
																	whiteSpace: "nowrap"
																},
																children: lead.followUpStage === 6 ? "Final Follow-up:" : [
																	"Follow-up ",
																	lead.followUpStage !== void 0 ? lead.followUpStage + 1 : 1,
																	":"
																]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "date",
																className: "form-control",
																value: lead.followUpDate || "",
																onChange: (e) => rescheduleFollowUp(lead.id, e.target.value),
																style: {
																	padding: "2px 6px",
																	fontSize: "0.8rem",
																	borderRadius: "6px",
																	border: "1px solid var(--border)",
																	background: "rgba(255, 255, 255, 0.05)",
																	color: "var(--text-main)",
																	cursor: "pointer",
																	width: "auto"
																},
																title: "Click to edit follow-up date directly"
															})]
														}), status && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															style: {
																backgroundColor: status.bg,
																color: status.color,
																padding: "2px 6px",
																borderRadius: "4px",
																fontSize: "0.7rem",
																fontWeight: "600",
																width: "fit-content"
															},
															children: status.label
														})]
													});
												})()]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											style: { textAlign: "right" },
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "flex",
													gap: "0.5rem",
													justifyContent: "flex-end"
												},
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
													href: `tel:${lead.phone}`,
													className: "btn-icon",
													title: "Call Customer",
													style: { color: "#3b82f6" },
													onClick: (e) => e.stopPropagation(),
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneCall, { size: 18 })
												}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "btn-icon",
													title: "Send WhatsApp Message (Hold Shift for Templates)",
													style: {
														color: "#25d366",
														background: "rgba(37, 211, 102, 0.15)",
														border: "1px solid rgba(37, 211, 102, 0.3)",
														borderRadius: "8px",
														padding: "5px",
														display: "inline-flex",
														alignItems: "center",
														justifyContent: "center"
													},
													onClick: (e) => {
														e.stopPropagation();
														if (e.shiftKey) {
															handleOpenWhatsAppTemplateForContact(lead.phone, lead.name);
														} else {
															handleDispatchWhatsApp(lead.phone);
														}
													},
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 18 })
												}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon",
													onClick: () => openActivityModal(lead),
													title: "Log Activity & Status Update",
													style: { color: "#10b981" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle2, { size: 18 })
												}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon",
													onClick: () => handleViewDetails(lead.id),
													title: "View Details",
													style: { color: "var(--primary)" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { size: 18 })
												}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon",
													onClick: () => openModal(lead),
													title: "Edit",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 18 })
												}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon",
													onClick: () => deleteLead(lead.id),
													style: { color: "var(--danger)" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 18 })
												})
												]
											})
										})
										]
									}, lead.id))
								})]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mobile-cards-view",
							children: filteredActiveLeads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									textAlign: "center",
									padding: "3rem",
									color: "var(--text-muted)"
								},
								children: "No active leads found."
							}) : filteredActiveLeads.map((lead) => {
								const scoreValue = lead.score !== void 0 ? lead.score : 50;
								const cat = getCategoryFromScore(scoreValue);
								const fStatus = getFollowUpStatus(lead.followUpDate);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mobile-lead-card",
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-header-row",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												display: "flex",
												alignItems: "center",
												gap: "0.5rem",
												flexWrap: "wrap"
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
												onClick: () => {
													markLeadRead(lead.id);
													openModal(lead);
												},
												children: lead.name
											}), lead.isUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												style: {
													fontSize: "0.68rem",
													background: "#fee2e2",
													color: "#b91c1c",
													border: "1px solid #fca5a5",
													padding: "2px 8px",
													borderRadius: "999px",
													fontWeight: 800
												},
												children: "UNREAD"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "badge",
												onClick: () => openActivityModal(lead),
												style: {
													fontSize: "0.68rem",
													background: "#dbeafe",
													color: "#1d4ed8",
													border: "1px solid #93c5fd",
													padding: "2px 7px",
													borderRadius: "6px",
													fontWeight: 600,
													cursor: "pointer"
												},
												title: "Click to update lead activity & status",
												children: "⚡ Click to Update Activity"
											}), (() => {
												const matchedEst = findEstByPhone(lead.phone);
												if (!onOpenEstimationByPhone) return null;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: (e) => {
														e.stopPropagation();
														onOpenEstimationByPhone(lead.phone || "", lead.name || "");
													},
													title: matchedEst ? `Open Estimation ${matchedEst.estNo} (verified by phone)` : "Create Estimation for this lead",
													style: {
														fontSize: "0.7rem",
														background: matchedEst ? "#f0fdf4" : "#eef2ff",
														color: matchedEst ? "#15803d" : "#4338ca",
														border: matchedEst ? "1px solid #86efac" : "1px solid #c7d2fe",
														padding: "2px 7px",
														borderRadius: "6px",
														fontWeight: 700,
														cursor: "pointer"
													},
													children: matchedEst ? `📄 ${matchedEst.estNo} · ₹${Number(matchedEst.grandTotal || 0).toLocaleString("en-IN")}` : "+ Est"
												});
											})()]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `status-badge ${getStatusColor(lead.status)}`,
											children: lead.status
										})]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-score-row",
										style: { marginTop: "0.25rem" },
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "mobile-score-badge",
											style: { color: cat.color },
											children: [
												"Score: ",
												scoreValue,
												" • ",
												cat.label
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "source-tag",
											children: lead.source || "Google"
										})]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-body-details",
										children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Phone:" }),
												" ",
												lead.phone
											]
										}),
											lead.place && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Place:" }),
													" ",
													lead.place
												]
											}),
											lead.followUpDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "flex",
													alignItems: "center",
													gap: "0.5rem",
													marginTop: "0.25rem",
													flexWrap: "wrap"
												},
												children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
													style: { fontSize: "0.8rem" },
													children: "Follow-up:"
												}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "date",
													className: "form-control",
													value: lead.followUpDate || "",
													onChange: (e) => rescheduleFollowUp(lead.id, e.target.value),
													style: {
														padding: "2px 6px",
														fontSize: "0.75rem",
														borderRadius: "4px",
														border: "1px solid var(--border)",
														width: "auto"
													}
												}),
													fStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "reminder-badge",
														style: {
															backgroundColor: fStatus.bg,
															color: fStatus.color,
															padding: "1px 4px",
															borderRadius: "4px",
															fontSize: "0.65rem"
														},
														children: fStatus.label
													})
												]
											})
										]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-actions-row",
										children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: `tel:${lead.phone}`,
											className: "btn btn-secondary-mobile",
											style: { color: "#3b82f6" },
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneCall, { size: 14 }), " Call"]
										}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											className: "btn btn-secondary-mobile",
											style: { color: "#25d366" },
											onClick: () => handleDispatchWhatsApp(lead.phone),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 14 }), " Message"]
										}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											className: "btn btn-secondary-mobile",
											onClick: () => handleViewDetails(lead.id),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { size: 14 }), " Profile"]
										}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											className: "btn btn-secondary-mobile",
											onClick: () => openModal(lead),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 14 }), " Edit"]
										}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											className: "btn btn-danger-mobile",
											onClick: () => deleteLead(lead.id),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 14 }), " Delete"]
										})
										]
									})
									]
								}, lead.id);
							})
						})]
					})]
				}),
				activeTab === "archive" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "archive-view-container",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "archive-sub-tabs",
						style: {
							display: "flex",
							gap: "1rem",
							marginBottom: "1.5rem"
						},
						children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: `btn ${archiveSubFilter === "Dead" ? "btn-primary" : "btn-secondary"}`,
							onClick: () => setArchiveSubFilter("Dead"),
							style: archiveSubFilter !== "Dead" ? {
								background: "var(--bg-card)",
								border: "1px solid var(--border)",
								color: "var(--text-muted)"
							} : {},
							children: [
								"Dead Leads (",
								archivedLeadsList.filter((l) => l.status === "Dead Lead").length,
								")"
							]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: `btn ${archiveSubFilter === "Fake" ? "btn-primary" : "btn-secondary"}`,
							onClick: () => setArchiveSubFilter("Fake"),
							style: archiveSubFilter !== "Fake" ? {
								background: "var(--bg-card)",
								border: "1px solid var(--border)",
								color: "var(--text-muted)"
							} : {},
							children: [
								"Fake Leads (",
								archivedLeadsList.filter((l) => l.status === "Fake Lead").length,
								")"
							]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: `btn ${archiveSubFilter === "Converted" ? "btn-primary" : "btn-secondary"}`,
							onClick: () => setArchiveSubFilter("Converted"),
							style: archiveSubFilter !== "Converted" ? {
								background: "var(--bg-card)",
								border: "1px solid var(--border)",
								color: "var(--text-muted)"
							} : {},
							children: [
								"Converted Leads (",
								archivedLeadsList.filter((l) => l.status === "Closed").length,
								")"
							]
						})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card table-container",
						style: { padding: "0.5rem" },
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "desktop-table-view",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "modern-table",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Lead Info" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Contact Details" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Source" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Archive Status" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Dates" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											style: { textAlign: "right" },
											children: "Actions"
										})
										]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									children: filteredArchiveLeads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											colSpan: "6",
											style: {
												textAlign: "center",
												padding: "3rem",
												color: "var(--text-muted)"
											},
											children: "No archived leads found in this category."
										})
									}) : filteredArchiveLeads.map((lead) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("tr", {
										children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "user-info",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "avatar",
													children: lead.name.substring(0, 2).toUpperCase()
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "user-details",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
														className: "lead-link-name",
														onClick: () => handleViewDetails(lead.id),
														children: lead.name
													})]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "user-details",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														display: "flex",
														alignItems: "center",
														gap: "0.5rem",
														marginBottom: "0.2rem"
													},
													children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Phone, {
														size: 14,
														color: "var(--text-muted)"
													}),
														" ",
														lead.phone
													]
												}), lead.place && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														display: "flex",
														alignItems: "center",
														gap: "0.5rem",
														color: "var(--text-muted)",
														fontSize: "0.8rem"
													},
													children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { size: 12 }),
														" ",
														lead.place
													]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "source-tag",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, {
													size: 12,
													style: { marginRight: "4px" }
												}), lead.source || "Google"]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `status-badge ${getStatusColor(lead.status)}`,
												children: lead.status
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "user-details",
												style: {
													fontSize: "0.85rem",
													color: "var(--text-muted)"
												},
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Start:" }),
														" ",
														lead.startDate || lead.date
													]
												}), lead.followUpDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Last Follow-up:" }),
														" ",
														lead.followUpDate
													]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											style: { textAlign: "right" },
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "flex",
													gap: "0.5rem",
													justifyContent: "flex-end"
												},
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon",
													onClick: () => handleViewDetails(lead.id),
													title: "View History & Timeline",
													style: { color: "var(--primary)" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { size: 18 })
												}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon",
													onClick: () => restoreLead(lead.id),
													title: "Restore to Active Leads",
													style: { color: "var(--success)" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.RotateCcw, { size: 18 })
												}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "btn-icon",
													onClick: () => deleteLead(lead.id),
													title: "Delete Lead Permanently",
													style: { color: "var(--danger)" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 18 })
												})
												]
											})
										})
										]
									}, lead.id))
								})]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mobile-cards-view",
							children: filteredArchiveLeads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									textAlign: "center",
									padding: "3rem",
									color: "var(--text-muted)"
								},
								children: "No archived leads found."
							}) : filteredArchiveLeads.map((lead) => {
								const scoreValue = lead.score !== void 0 ? lead.score : 50;
								const cat = getCategoryFromScore(scoreValue);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mobile-lead-card",
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-header-row",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											onClick: () => handleViewDetails(lead.id),
											children: lead.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `status-badge ${getStatusColor(lead.status)}`,
											children: lead.status
										})]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-score-row",
										style: { marginTop: "0.25rem" },
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "mobile-score-badge",
											style: { color: cat.color },
											children: [
												"Score: ",
												scoreValue,
												" • ",
												cat.label
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "source-tag",
											children: lead.source || "Google"
										})]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-body-details",
										children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Phone:" }),
												" ",
												lead.phone
											]
										}),
											lead.place && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Place:" }),
													" ",
													lead.place
												]
											}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Start:" }),
													" ",
													lead.startDate || lead.date
												]
											})
										]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-actions-row",
										children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											className: "btn btn-secondary-mobile",
											onClick: () => handleViewDetails(lead.id),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { size: 14 }), " Profile"]
										}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											className: "btn btn-secondary-mobile",
											onClick: () => restoreLead(lead.id),
											style: { color: "var(--success)" },
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.RotateCcw, { size: 14 }), " Restore"]
										}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											className: "btn btn-danger-mobile",
											onClick: () => deleteLead(lead.id),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 14 }), " Delete"]
										})
										]
									})
									]
								}, lead.id);
							})
						})]
					})]
				}),
				activeTab === "lead-details" && currentLead && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lead-details-view-container",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						className: "btn btn-secondary",
						onClick: () => setActiveTab(isArchived(currentLead) ? "archive" : "leads"),
						style: {
							marginBottom: "1.5rem",
							background: "transparent",
							border: "1px solid var(--border)",
							color: "var(--text-main)"
						},
						children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowLeft, { size: 16 }),
							" Back to ",
							isArchived(currentLead) ? "Archive List" : "Leads List"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "details-grid",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card profile-sidebar-card",
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "profile-hero",
								children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "profile-avatar",
									children: currentLead.name.substring(0, 2).toUpperCase()
								}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: currentLead.name })
								]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "profile-divider" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "profile-quick-actions",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: `tel:${currentLead.phone}`,
									className: "action-btn-circle phone",
									title: "Call Customer",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Phone, { size: 20 })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: `https://wa.me/${currentLead.phone.replace(/[^0-9]/g, "")}`,
									target: "_blank",
									rel: "noreferrer",
									className: "action-btn-circle whatsapp",
									title: "Send WhatsApp Message",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageSquare, { size: 20 })
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								style: { marginTop: "1.5rem" },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Pipeline Status" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									className: `form-control status-badge ${getStatusColor(currentLead.status)}`,
									value: currentLead.status,
									onChange: (e) => updateStatus(currentLead.id, e.target.value),
									style: {
										width: "100%",
										cursor: "pointer",
										appearance: "none",
										textAlign: "center"
									},
									children: STATUSES.map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
										value: s.value,
										children: s.value
									}, s.value))
								})]
							}),
								isArchived(currentLead) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									className: "btn btn-primary",
									onClick: () => restoreLead(currentLead.id),
									style: {
										width: "100%",
										display: "flex",
										alignItems: "center",
										justifyContent: "center",
										gap: "0.5rem",
										marginTop: "1rem"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.RotateCcw, { size: 16 }), " Restore Lead"]
								}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "profile-details-list",
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "detail-item",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "label",
											children: "Phone:"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "val",
											children: currentLead.phone
										})]
									}),
										currentLead.place && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "detail-item",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "label",
												children: "Location:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "val",
												children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, {
													size: 12,
													style: {
														display: "inline",
														marginRight: "4px"
													}
												}),
													" ",
													currentLead.place
												]
											})]
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "detail-item",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "label",
												children: "Source:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "val",
												children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, {
													size: 12,
													style: {
														display: "inline",
														marginRight: "4px"
													}
												}),
													" ",
													currentLead.source || "Google"
												]
											})]
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "detail-item",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "label",
												children: "Start Date:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "val",
												children: currentLead.startDate || currentLead.date
											})]
										})
									]
								}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "profile-divider" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "follow-up-reschedule-widget",
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Calendar, {
											size: 14,
											style: {
												display: "inline",
												marginRight: "6px"
											}
										}), " Scheduled Follow-up"]
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: "form-control",
										value: currentLead.followUpDate || "",
										onChange: (e) => rescheduleFollowUp(currentLead.id, e.target.value),
										style: { marginTop: "0.5rem" }
									}),
										currentLead.followUpDate && (() => {
											const status = getFollowUpStatus(currentLead.followUpDate);
											if (!status) return null;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "reminder-badge",
												style: {
													backgroundColor: status.bg,
													color: status.color,
													display: "inline-block",
													marginTop: "0.5rem",
													width: "100%",
													textAlign: "center",
													padding: "4px",
													borderRadius: "4px",
													fontSize: "0.75rem",
													fontWeight: "bold"
												},
												children: status.label === "Overdue" ? `Overdue (${status.days} days)` : status.label
											});
										})()
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "details-history-area",
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "glass-card logger-card",
								style: { marginBottom: "1.5rem" },
								children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Log Interaction with Customer" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "log-type-tabs",
									children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										className: `log-tab ${logType === "call" ? "active" : ""}`,
										onClick: () => setLogType("call"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneCall, { size: 16 }), " Phone Call"]
									}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										className: `log-tab ${logType === "whatsapp" ? "active" : ""}`,
										onClick: () => setLogType("whatsapp"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 16 }), " WhatsApp Note"]
									}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										className: `log-tab ${logType === "note" ? "active" : ""}`,
										onClick: () => setLogType("note"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 16 }), " Internal Note"]
									})
									]
								}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: addManualLog,
									style: { marginTop: "1rem" },
									children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											display: "flex",
											gap: "1rem",
											flexWrap: "wrap",
											marginBottom: "1rem"
										},
										children: [logType === "call" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "form-group",
											style: {
												flex: 1,
												minWidth: "150px",
												marginBottom: 0
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Call Outcome" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												className: "form-control",
												value: logCallOutcome,
												onChange: (e) => setLogCallOutcome(e.target.value),
												children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "Answered",
													children: "Answered"
												}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "No Answer",
													children: "No Answer"
												}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "Busy",
													children: "Busy / Waiting"
												}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "Voicemail",
													children: "Voicemail"
												}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "Rejected",
													children: "Call Rejected"
												})
												]
											})]
										}), logType === "whatsapp" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "form-group",
											style: {
												flex: 1,
												minWidth: "150px",
												marginBottom: 0
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Message Direction" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												className: "form-control",
												value: logWhatsAppDirection,
												onChange: (e) => setLogWhatsAppDirection(e.target.value),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "Sent",
													children: "Sent Message"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "Received",
													children: "Received Reply"
												})]
											})]
										})]
									}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "form-group",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Interaction Notes / Summary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											className: "form-control",
											placeholder: logType === "call" ? "e.g. Discussed pricing and timeline. Lead seems very interested." : logType === "whatsapp" ? "e.g. Sent brochure and pricing details as PDF." : "e.g. Notes on custom specifications mentioned during initial inquiry.",
											value: logText,
											onChange: (e) => setLogText(e.target.value),
											required: true,
											style: { minHeight: "80px" }
										})]
									}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											display: "flex",
											justifyContent: "flex-end"
										},
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "submit",
											className: "btn btn-primary",
											style: { padding: "0.6rem 1.2rem" },
											children: "Submit Interaction"
										})
									})
									]
								})
								]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "glass-card voice-messages-lead-card",
								style: { marginBottom: "1.5rem" },
								children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "section-title-wrapper",
									style: {
										display: "flex",
										alignItems: "center",
										justifyContent: "space-between",
										marginBottom: "1rem",
										borderBottom: "1px solid var(--border)",
										paddingBottom: "0.5rem"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											display: "flex",
											alignItems: "center",
											gap: "0.5rem"
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Mic, {
											size: 18,
											className: "text-primary"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											style: { margin: 0 },
											children: "Voice Messages"
										})]
									}), whatsappStatusText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										style: {
											fontSize: "0.8rem",
											background: "rgba(99, 102, 241, 0.15)",
											color: "var(--primary)",
											padding: "0.2rem 0.6rem",
											borderRadius: "12px",
											border: "1px solid rgba(99, 102, 241, 0.3)",
											fontWeight: "600"
										},
										children: whatsappStatusText
									})]
								}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									style: {
										color: "var(--text-muted)",
										fontSize: "0.85rem",
										marginBottom: "1rem"
									},
									children: [
										"Click a voice clip to auto-send to client chat, ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "drag & drop the button" }),
										" into WhatsApp Web, or click ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Download, {
											size: 13,
											style: {
												verticalAlign: "middle",
												margin: "0 2px"
											}
										}),
										" to download the MP3 file!"
									]
								}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "voice-message-buttons-grid",
									style: {
										display: "grid",
										gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
										gap: "0.75rem"
									},
									children: voices.filter((v) => v.active).map((voice) => {
										const isSent = (currentLead.sentVoices || []).includes(voice.id);
										const isSending = sendingVoiceId === voice.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												display: "flex",
												alignItems: "center",
												gap: "0.5rem",
												padding: "0.6rem 0.8rem",
												borderRadius: "10px",
												border: isSent ? "1px solid rgba(16, 185, 129, 0.4)" : "1px solid var(--border)",
												background: isSent ? "rgba(16, 185, 129, 0.05)" : "rgba(255, 255, 255, 0.02)",
												transition: "all 0.2s ease"
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												className: `voice-send-btn ${isSent ? "sent" : ""}`,
												disabled: isSending,
												draggable: !isSending,
												onDragStart: (e) => handleVoiceButtonDragStart(e, voice, currentLead.id),
												onDragEnd: (e) => handleVoiceButtonDragEnd(e, voice, currentLead.id),
												onClick: () => sendVoiceMessage(currentLead.id, voice),
												style: {
													display: "flex",
													alignItems: "center",
													justifyContent: "space-between",
													background: "transparent",
													border: "none",
													color: isSent ? "#34d399" : "var(--text-main)",
													cursor: isSending ? "not-allowed" : "grab",
													fontSize: "0.9rem",
													fontWeight: "600",
													flex: 1,
													textAlign: "left",
													padding: 0
												},
												title: "Click to send to WhatsApp, or drag onto WhatsApp Web",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														display: "flex",
														alignItems: "center",
														gap: "0.5rem"
													},
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Volume2, {
														size: 16,
														color: isSent ? "#34d399" : "var(--primary)"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: voice.name })]
												}), isSending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "sending-spinner" }) : isSent ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													style: {
														fontSize: "0.8rem",
														fontWeight: "bold",
														color: "#34d399"
													},
													children: "Sent ✓"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "send-action-text",
													style: {
														fontSize: "0.8rem",
														opacity: .7,
														color: "var(--primary)"
													},
													children: "Send / Drag"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: (e) => {
													e.stopPropagation();
													downloadVoiceClip(voice);
												},
												title: "Download voice clip file (.mp3)",
												style: {
													background: "rgba(255, 255, 255, 0.05)",
													border: "1px solid var(--border)",
													borderRadius: "6px",
													padding: "0.35rem 0.5rem",
													color: "var(--text-muted)",
													cursor: "pointer",
													display: "flex",
													alignItems: "center",
													justifyContent: "center",
													transition: "all 0.2s ease"
												},
												onMouseEnter: (e) => {
													e.currentTarget.style.color = "var(--primary)";
													e.currentTarget.style.borderColor = "var(--primary)";
												},
												onMouseLeave: (e) => {
													e.currentTarget.style.color = "var(--text-muted)";
													e.currentTarget.style.borderColor = "var(--border)";
												},
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Download, { size: 14 })
											})]
										}, voice.id);
									})
								}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "voice-send-logs-section",
									style: { marginTop: "2rem" },
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										style: {
											fontSize: "1rem",
											fontWeight: "600",
											marginBottom: "0.75rem"
										},
										children: "Voice Send Logs"
									}), !currentLead.voiceLogs || currentLead.voiceLogs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "empty-state",
										style: {
											padding: "1rem",
											border: "1px dashed var(--border)",
											borderRadius: "8px"
										},
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											style: { fontSize: "0.85rem" },
											children: "No voice messages have been sent to this lead yet."
										})
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "table-container",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
											className: "modern-table",
											style: {
												width: "100%",
												borderCollapse: "collapse",
												marginTop: "0.5rem"
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
													style: { borderBottom: "1px solid var(--border)" },
													children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														style: {
															fontSize: "0.8rem",
															padding: "0.5rem 1rem"
														},
														children: "Voice Name"
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														style: {
															fontSize: "0.8rem",
															padding: "0.5rem 1rem"
														},
														children: "Sent By"
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														style: {
															fontSize: "0.8rem",
															padding: "0.5rem 1rem"
														},
														children: "Date & Time"
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														style: {
															fontSize: "0.8rem",
															padding: "0.5rem 1rem"
														},
														children: "Status"
													})
													]
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
												children: currentLead.voiceLogs.map((log) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("tr", {
													style: { borderBottom: "1px solid rgba(255,255,255,0.03)" },
													children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														style: {
															fontSize: "0.85rem",
															padding: "0.75rem 1rem"
														},
														children: log.voiceName
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														style: {
															fontSize: "0.85rem",
															padding: "0.75rem 1rem"
														},
														children: log.sentBy
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														style: {
															fontSize: "0.85rem",
															padding: "0.75rem 1rem"
														},
														children: [
															log.date,
															" at ",
															log.time
														]
													}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														style: {
															fontSize: "0.85rem",
															padding: "0.75rem 1rem"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															style: {
																color: log.status === "Sent" ? "#34d399" : "#ef4444",
																fontWeight: "bold"
															},
															children: log.status
														})
													})
													]
												}, log.id))
											})]
										})
									})]
								})
								]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "glass-card timeline-card",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Customer Interaction History" }), !currentLead.history || currentLead.history.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "empty-state",
									style: { padding: "2rem" },
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "No history entries found. System alerts and manual notes will appear here." })
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "customer-timeline",
									children: [currentLead.history.map((item) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("div", {
										className: "timeline-item",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `timeline-badge-icon ${item.type}`,
											children: [
												item.type === "call" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneCall, { size: 12 }),
												item.type === "whatsapp" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 12 }),
												item.type === "note" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 12 }),
												item.type === "system" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Activity, { size: 12 })
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "timeline-body",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "timeline-title-row",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: item.title || (item.type === "system" ? "System Notification" : "Note") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														display: "flex",
														alignItems: "center",
														gap: "0.5rem"
													},
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "timeline-date",
														children: item.date
													}), item.type !== "system" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														style: {
															display: "flex",
															gap: "0.25rem"
														},
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															className: "btn-icon",
															style: {
																padding: "2px",
																color: "var(--text-muted)"
															},
															onClick: () => handleEditHistoryItem(item),
															title: "Edit Activity",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 12 })
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															className: "btn-icon",
															style: {
																padding: "2px",
																color: "var(--danger)"
															},
															onClick: () => handleDeleteHistoryItem(item.id),
															title: "Delete Activity",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 12 })
														})]
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "timeline-text",
												children: item.text
											})]
										})]
									}, item.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "timeline-item",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "timeline-badge-icon system",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Activity, { size: 12 })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "timeline-body",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "timeline-title-row",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "System Notification" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "timeline-date",
													children: currentLead.startDate || currentLead.date
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "timeline-text",
												children: "Lead generated in database"
											})]
										})]
									})]
								})]
							})
							]
						})]
					})]
				}),
				activeTab === "team-performance" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CrmTeamPerformance, {
					leads,
					tasks,
					allUsers,
					currentUser,
					isAdmin: isCrmAdmin,
					onSelectStaffFilter: (id) => setAdminStaffFilter(id),
					mode: "performance"
				}),
				activeTab === "telecalling-control" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CrmTeamPerformance, {
					leads,
					tasks,
					allUsers,
					currentUser,
					isAdmin: isCrmAdmin,
					onSelectStaffFilter: (id) => setAdminStaffFilter(id),
					mode: "telecalling"
				}),
				activeTab === "2d-overdue" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SmartOverdueMonitor, {
					leads: scopedLeads,
					allUsers,
					isAdmin: isCrmAdmin,
					onOpenLead: (id) => {
						setSelectedLeadId(id);
						setActiveTab("lead-details");
					},
					onCompleteFollowUp: ({ leadId, remarks, status, nextFollowUpDate, completedAtIso }) => {
						const todayStr = completedAtIso.slice(0, 10);
						const entry = {
							id: String(Date.now()),
							type: "call",
							title: "Follow-up Completed",
							date: todayStr,
							text: `${remarks} (Completed at ${new Date(completedAtIso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })})`
						};
						setLeads((prev) =>
							prev.map((l) => {
								if (l.id !== leadId) return l;
								const nextStage = Math.min(7, (l.followUpStage || 0) + 1);
								return {
									...l,
									status,
									followUpStage: nextStage,
									followUpDate: nextFollowUpDate || "",
									history: [entry, ...(l.history || [])]
								};
							})
						);
						setTasks((prev) =>
							prev.map((t) =>
								t.leadId === leadId && t.status !== "Completed"
									? nextFollowUpDate
										? { ...t, dueDate: nextFollowUpDate, status: "Pending" }
										: { ...t, status: "Completed" }
									: t
							)
						);
					},
					onReassignLead: (leadId, targetUser) => {
						const todayStr = new Date().toISOString().slice(0, 10);
						setLeads((prev) =>
							prev.map((l) =>
								l.id === leadId
									? {
										...l,
										owner_id: targetUser.id,
										owner_name: targetUser.name,
										history: [
											{
												id: String(Date.now()),
												type: "system",
												date: todayStr,
												title: "Lead Reassigned by Admin",
												text: `Reassigned to ${targetUser.name} (${targetUser.role}) from Overdue Monitor.`
											},
											...(l.history || [])
										]
									}
									: l
							)
						);
					}
				}),
				activeTab === "analytics" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "analytics-view-container",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "dashboard-grid",
						style: { marginBottom: "1.5rem" },
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card section-card",
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "section-title-wrapper",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.TrendingUp, {
									className: "title-icon text-success",
									size: 20
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Lead Conversion Report" })]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "analytics-box",
								style: {
									textAlign: "center",
									padding: "1rem 0"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "conversion-huge",
									style: {
										fontSize: "3rem",
										fontWeight: "bold",
										color: "var(--success)"
									},
									children: [conversionRate, "%"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									style: { color: "var(--text-muted)" },
									children: "Overall Conversion Rate (Closed / Total Valid Leads)"
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pipeline-breakdown",
								style: { marginTop: "1.5rem" },
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									style: { marginBottom: "1rem" },
									children: "Pipeline Status Distribution"
								}), STATUSES.map((s) => {
									const count = statusCounts[s.value] || 0;
									const percent = leads.length > 0 ? (count / leads.length * 100).toFixed(0) : 0;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pipeline-bar-wrapper",
										style: { marginBottom: "1rem" },
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												display: "flex",
												justifyContent: "space-between",
												fontSize: "0.85rem",
												marginBottom: "0.25rem"
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												children: [
													s.value,
													" (",
													count,
													")"
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [percent, "%"] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "progress-bar-bg",
											style: {
												height: "8px",
												background: "rgba(255,255,255,0.05)",
												borderRadius: "4px",
												overflow: "hidden"
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `progress-bar-fill ${getStatusColor(s.value)}`,
												style: {
													width: `${percent}%`,
													height: "100%",
													borderRadius: "4px",
													background: s.value === "New" ? "#3b82f6" : s.value === "Contacted" ? "#8b5cf6" : s.value === "In Progress" ? "#f59e0b" : (s.value === "Requirement Received" || s.value === "Quote Received") ? "#06b6d4" : (s.value === "Quote Sent" || s.value === "Quote Sended") ? "#a855f7" : s.value === "Quote Revised" ? "#ec4899" : s.value === "Closed" ? "#10b981" : s.value === "Dead Lead" ? "#9ca3af" : "#ef4444"
												}
											})
										})]
									}, s.value);
								})]
							})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card section-card",
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "section-title-wrapper",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.BarChart3, {
									className: "title-icon text-primary",
									size: 20
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Sales Activity & Performance" })]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "analytics-grid",
								style: {
									display: "grid",
									gridTemplateColumns: "1fr 1fr",
									gap: "1rem",
									marginTop: "1rem"
								},
								children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "analytics-stat-card",
									style: {
										background: "rgba(0,0,0,0.15)",
										padding: "1rem",
										borderRadius: "8px",
										border: "1px solid var(--border)"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "lbl",
										style: {
											color: "var(--text-muted)",
											fontSize: "0.8rem"
										},
										children: "Total Calls Logged"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "val",
										style: {
											fontSize: "1.8rem",
											fontWeight: "bold",
											color: "var(--text-main)",
											marginTop: "0.25rem"
										},
										children: totalCalls
									})]
								}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "analytics-stat-card",
									style: {
										background: "rgba(0,0,0,0.15)",
										padding: "1rem",
										borderRadius: "8px",
										border: "1px solid var(--border)"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "lbl",
										style: {
											color: "var(--text-muted)",
											fontSize: "0.8rem"
										},
										children: "WhatsApp Actions"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "val",
										style: {
											fontSize: "1.8rem",
											fontWeight: "bold",
											color: "var(--text-main)",
											marginTop: "0.25rem"
										},
										children: totalWhatsAppLogs
									})]
								}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "analytics-stat-card",
									style: {
										background: "rgba(0,0,0,0.15)",
										padding: "1rem",
										borderRadius: "8px",
										border: "1px solid var(--border)"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "lbl",
										style: {
											color: "var(--text-muted)",
											fontSize: "0.8rem"
										},
										children: "Notes Created"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "val",
										style: {
											fontSize: "1.8rem",
											fontWeight: "bold",
											color: "var(--text-main)",
											marginTop: "0.25rem"
										},
										children: totalNoteLogs
									})]
								}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "analytics-stat-card",
									style: {
										background: "rgba(0,0,0,0.15)",
										padding: "1rem",
										borderRadius: "8px",
										border: "1px solid var(--border)"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "lbl",
										style: {
											color: "var(--text-muted)",
											fontSize: "0.8rem"
										},
										children: "Average score (Active)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "val",
										style: {
											fontSize: "1.8rem",
											fontWeight: "bold",
											color: "var(--text-main)",
											marginTop: "0.25rem"
										},
										children: averageScore
									})]
								})
								]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "performance-summary-text",
								style: {
									marginTop: "1.5rem",
									padding: "1rem",
									borderLeft: "3px solid var(--accent)",
									background: "rgba(139, 92, 246, 0.05)",
									borderRadius: "0 8px 8px 0",
									fontSize: "0.85rem"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Hot Leads Ratio:" }),
										" ",
										activeLeads.length > 0 ? (activeLeads.filter((l) => (l.score || 50) >= 70).length / activeLeads.length * 100).toFixed(0) : 0,
										"% of your active leads are categorised as ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Hot" }),
										" or ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Very Hot" }),
										". Keep following up on them daily to close deals."
									]
								})
							})
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card section-card",
						style: { width: "100%" },
						children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "section-title-wrapper",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, {
								className: "title-icon text-accent",
								size: 20
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Source-wise Lead Report" })]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "desktop-table-view",
							style: { marginTop: "1rem" },
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "modern-table",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Lead Source" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Total Leads" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Active Leads" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Closed Deals" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Conversion Rate" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											style: { width: "35%" },
											children: "Distribution Graph"
										})
										]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									children: sourceStats.map((stat) => {
										const distributionPercent = leads.length > 0 ? (stat.count / leads.length * 100).toFixed(0) : 0;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: stat.name }) }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: stat.count }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: stat.activeCount }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: stat.closed }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													style: { color: parseFloat(stat.rate) >= 30 ? "var(--success)" : "var(--text-main)" },
													children: [stat.rate, "%"]
												})
											}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														display: "flex",
														alignItems: "center",
														gap: "0.5rem"
													},
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "progress-bar-bg",
														style: {
															flex: 1,
															height: "8px",
															background: "rgba(255,255,255,0.05)",
															borderRadius: "4px",
															overflow: "hidden"
														},
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															style: {
																width: `${distributionPercent}%`,
																height: "100%",
																background: "var(--accent)",
																borderRadius: "4px"
															}
														})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														style: {
															fontSize: "0.8rem",
															color: "var(--text-muted)",
															width: "30px",
															textAlign: "right"
														},
														children: [distributionPercent, "%"]
													})]
												})
											})
											]
										}, stat.name);
									})
								})]
							})
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mobile-cards-view",
							children: sourceStats.map((stat) => {
								const distributionPercent = leads.length > 0 ? (stat.count / leads.length * 100).toFixed(0) : 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mobile-lead-card",
									style: { padding: "1rem" },
									children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-header-row",
										style: {
											borderBottom: "1px solid var(--border)",
											paddingBottom: "0.5rem",
											marginBottom: "0.5rem"
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [stat.name, " Source"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Count: ", stat.count] })]
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Active:" }),
											" ",
											stat.activeCount
										]
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Closed:" }),
											" ",
											stat.closed,
											" deals"
										]
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Conversion Rate:" }),
											" ",
											stat.rate,
											"%"
										]
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											display: "flex",
											alignItems: "center",
											gap: "0.5rem",
											marginTop: "0.5rem"
										},
										children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											style: {
												fontSize: "0.75rem",
												color: "var(--text-muted)"
											},
											children: "Share:"
										}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "progress-bar-bg",
											style: {
												flex: 1,
												height: "6px",
												background: "rgba(255,255,255,0.05)",
												borderRadius: "4px",
												overflow: "hidden"
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												style: {
													width: `${distributionPercent}%`,
													height: "100%",
													background: "var(--accent)"
												}
											})
										}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											style: {
												fontSize: "0.75rem",
												color: "var(--text-muted)"
											},
											children: [distributionPercent, "%"]
										})
										]
									})
									]
								}, stat.name);
							})
						})
						]
					})]
				}),
				activeTab === "hosting" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hosting-view-container",
					style: {
						display: "flex",
						flexDirection: "column",
						gap: "2rem"
					},
					children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "stats-grid",
						style: { marginBottom: 0 },
						children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card stat-box",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "stat-content",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Hosting Clients" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "value",
									children: hostingClients.length
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "stat-icon-wrapper",
								style: {
									background: "rgba(59, 130, 246, 0.1)",
									color: "#60a5fa"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Users, { size: 24 })
							})]
						}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card stat-box",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "stat-content",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Server Nodes (Active)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "value",
									children: [
										servers.filter((s) => s.status === "Online").length,
										" / ",
										servers.length
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "stat-icon-wrapper",
								style: {
									background: "rgba(16, 185, 129, 0.1)",
									color: "#34d399"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Server, { size: 24 })
							})]
						}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card stat-box",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "stat-content",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Hosted Domain Names" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "value",
									children: hostingClients.filter((c) => c.domain).length
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "stat-icon-wrapper",
								style: {
									background: "rgba(139, 92, 246, 0.1)",
									color: "#a78bfa"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, { size: 24 })
							})]
						}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card stat-box",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "stat-content",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Hosting MRR" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "value",
									children: ["$", hostingClients.reduce((acc, c) => acc + (c.billingCycle === "Monthly" ? c.price : Math.round(c.price / 12)), 0)]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "stat-icon-wrapper",
								style: {
									background: "rgba(245, 158, 11, 0.1)",
									color: "#fbbf24"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.TrendingUp, { size: 24 })
							})]
						})
						]
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card section-card",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "section-title-wrapper",
							style: {
								justifyContent: "space-between",
								alignItems: "center"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									alignItems: "center",
									gap: "0.75rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Server, {
									className: "title-icon text-primary",
									size: 20
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Active Server Infrastructure" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "source-tag",
								children: "Region Distributer"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hosting-servers-grid",
							children: servers.map((server) => {
								const clientsOnServer = hostingClients.filter((c) => c.serverId === server.id).length;
								const isPinging = pingStatus[server.id] === "pinging";
								const pingVal = pingStatus[server.id];
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `glass-card server-card ${server.status.toLowerCase()}`,
									children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "server-header",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "server-title",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.HardDrive, {
												size: 18,
												color: "var(--primary)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: server.name })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `server-status-pill ${server.status.toLowerCase()}`,
											children: server.status
										})]
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "server-ip",
										children: [
											server.ip,
											" • ",
											server.region
										]
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "server-metrics",
										children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "metric-row",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "metric-info",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "CPU Core Usage" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [server.cpu, "%"] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "metric-bar-bg",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "metric-bar-fill",
													style: {
														width: `${server.cpu}%`,
														background: server.cpu > 80 ? "var(--danger)" : server.cpu > 50 ? "var(--warning)" : "var(--success)"
													}
												})
											})]
										}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "metric-row",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "metric-info",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Memory (RAM)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [server.ram, "%"] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "metric-bar-bg",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "metric-bar-fill",
													style: {
														width: `${server.ram}%`,
														background: server.ram > 80 ? "var(--danger)" : server.ram > 50 ? "var(--warning)" : "var(--primary)"
													}
												})
											})]
										}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "metric-row",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "metric-info",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Disk (NVMe Raid)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [server.disk, "%"] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "metric-bar-bg",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "metric-bar-fill",
													style: {
														width: `${server.disk}%`,
														background: server.disk > 80 ? "var(--danger)" : "var(--accent)"
													}
												})
											})]
										}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												display: "flex",
												justifyContent: "space-between",
												fontSize: "0.8rem",
												color: "var(--text-muted)",
												marginTop: "0.25rem"
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Bandwidth: ", server.bandwidth] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Uptime: ", server.uptime] })]
										}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												fontSize: "0.8rem",
												color: "var(--text-muted)",
												display: "flex",
												justifyContent: "space-between",
												borderTop: "1px dashed var(--border)",
												paddingTop: "0.5rem",
												marginTop: "0.25rem"
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												children: [
													"Clients: ",
													clientsOnServer,
													" hosted"
												]
											}), pingVal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												style: {
													color: pingVal === "Timeout" ? "var(--danger)" : "var(--success)",
													fontWeight: "bold"
												},
												children: isPinging ? "Pinging..." : `Ping: ${pingVal}`
											})]
										})
										]
									}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "server-actions",
										children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: "btn-icon",
											onClick: () => handlePingServer(server.id),
											title: "Ping Test Connection",
											disabled: isPinging,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Wifi, { size: 14 })
										}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: "btn-icon",
											onClick: () => handleRebootServer(server.id),
											title: "Soft Reboot Server",
											style: { color: "var(--warning)" },
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.RefreshCw, { size: 14 })
										}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: "btn-icon",
											onClick: () => {
												setServerFormData(server);
												setEditingServerId(server.id);
												setIsServerModalOpen(true);
											},
											title: "Edit Node settings",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 14 })
										}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: "btn-icon",
											onClick: () => handleDeleteServer(server.id),
											title: "Delete Server Node",
											style: { color: "var(--danger)" },
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 14 })
										})
										]
									})
									]
								}, server.id);
							})
						})]
					}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card section-card",
						children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "section-title-wrapper",
							style: {
								justifyContent: "space-between",
								alignItems: "center",
								flexWrap: "wrap",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									alignItems: "center",
									gap: "0.75rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, {
									className: "title-icon text-accent",
									size: 20
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Hosted Clients & Domains" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									gap: "0.75rem",
									flexWrap: "wrap"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									placeholder: "Search client or domain...",
									className: "form-control",
									value: filterHostingSearch,
									onChange: (e) => setFilterHostingSearch(e.target.value),
									style: {
										padding: "0.4rem 0.8rem",
										fontSize: "0.85rem",
										width: "200px"
									}
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control",
									value: filterHostingServer,
									onChange: (e) => setFilterHostingServer(e.target.value),
									style: {
										padding: "0.4rem 0.8rem",
										fontSize: "0.85rem",
										width: "150px"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "All",
										children: "All Servers"
									}), servers.map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
										value: s.id,
										children: s.name
									}, s.id))]
								})]
							})]
						}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "desktop-table-view",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "modern-table",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Client & Domain" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Hosting Package" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Server Node" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Status" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Billing" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Expiry / Renew" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											style: { textAlign: "right" },
											children: "Actions"
										})
										]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									children: hostingClients.filter((c) => {
										const matchesSearch = c.clientName.toLowerCase().includes(filterHostingSearch.toLowerCase()) || c.domain.toLowerCase().includes(filterHostingSearch.toLowerCase());
										const matchesServer = filterHostingServer === "All" || c.serverId === filterHostingServer;
										return matchesSearch && matchesServer;
									}).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											colSpan: "7",
											style: {
												textAlign: "center",
												padding: "3rem",
												color: "var(--text-muted)"
											},
											children: "No hosting accounts found matching the search filters."
										})
									}) : hostingClients.filter((c) => {
										const matchesSearch = c.clientName.toLowerCase().includes(filterHostingSearch.toLowerCase()) || c.domain.toLowerCase().includes(filterHostingSearch.toLowerCase());
										const matchesServer = filterHostingServer === "All" || c.serverId === filterHostingServer;
										return matchesSearch && matchesServer;
									}).map((client) => {
										const srv = servers.find((s) => s.id === client.serverId);
										const daysLeft = getDomainExpiryDays(client.expiryDate);
										let expCls = "safe";
										if (daysLeft < 7) expCls = "danger";
										else if (daysLeft < 30) expCls = "warning";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: {
														fontWeight: "600",
														color: "var(--text-main)"
													},
													children: client.clientName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														fontSize: "0.8rem",
														color: "var(--primary)",
														display: "flex",
														alignItems: "center",
														gap: "4px",
														marginTop: "2px"
													},
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, { size: 11 }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
														href: `https://${client.domain}`,
														target: "_blank",
														rel: "noreferrer",
														style: {
															color: "inherit",
															textDecoration: "none"
														},
														children: client.domain
													})]
												})]
											}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													style: {
														fontSize: "0.85rem",
														fontWeight: "500"
													},
													children: client.packageType
												})
											}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: { fontSize: "0.85rem" },
													children: srv ? srv.name : "Unassigned"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: {
														fontSize: "0.75rem",
														color: "var(--text-muted)",
														fontFamily: "monospace"
													},
													children: client.ip || "No IP"
												})]
											}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `server-status-pill ${client.status.toLowerCase()}`,
													style: { fontSize: "0.7rem" },
													children: client.status
												})
											}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
													style: { color: "var(--success)" },
													children: ["$", client.price]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													style: {
														fontSize: "0.75rem",
														color: "var(--text-muted)"
													},
													children: [" / ", client.billingCycle]
												})]
											}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														fontSize: "0.8rem",
														color: "var(--text-muted)"
													},
													children: ["Exp: ", client.expiryDate]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: { marginTop: "4px" },
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `expiry-badge ${expCls}`,
														children: daysLeft <= 0 ? "Expired" : `${daysLeft} days left`
													})
												})]
											}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												style: { textAlign: "right" },
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														display: "flex",
														gap: "0.25rem",
														justifyContent: "flex-end"
													},
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														className: "btn-icon",
														onClick: () => {
															setClientFormData(client);
															setEditingClientId(client.id);
															setIsClientModalOpen(true);
														},
														title: "Edit hosting settings",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 16 })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														className: "btn-icon",
														style: { color: "var(--danger)" },
														onClick: () => handleDeleteClient(client.id),
														title: "Delete Hosting Client",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 16 })
													})]
												})
											})
											]
										}, client.id);
									})
								})]
							})
						}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mobile-cards-view",
							children: hostingClients.filter((c) => {
								const matchesSearch = c.clientName.toLowerCase().includes(filterHostingSearch.toLowerCase()) || c.domain.toLowerCase().includes(filterHostingSearch.toLowerCase());
								const matchesServer = filterHostingServer === "All" || c.serverId === filterHostingServer;
								return matchesSearch && matchesServer;
							}).map((client) => {
								const srv = servers.find((s) => s.id === client.serverId);
								const daysLeft = getDomainExpiryDays(client.expiryDate);
								let expCls = "safe";
								if (daysLeft < 7) expCls = "danger";
								else if (daysLeft < 30) expCls = "warning";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mobile-lead-card",
									style: {
										display: "flex",
										flexDirection: "column",
										gap: "0.5rem"
									},
									children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-header-row",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: client.clientName }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `server-status-pill ${client.status.toLowerCase()}`,
											children: client.status
										})]
									}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											fontSize: "0.85rem",
											color: "var(--primary)",
											display: "flex",
											alignItems: "center",
											gap: "4px"
										},
										children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, { size: 12 }),
											" ",
											client.domain
										]
									}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: {
											fontSize: "0.85rem",
											color: "var(--text-muted)"
										},
										children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Package:" }),
												" ",
												client.packageType,
												" ($",
												client.price,
												"/",
												client.billingCycle,
												")"
											]
										}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Node:" }),
												" ",
												srv ? srv.name : "Unassigned"
											]
										}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Expiry:" }),
												" ",
												client.expiryDate,
												" (",
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: expCls,
													children: [daysLeft, " days"]
												}),
												")"
											]
										})
										]
									}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "card-actions-row",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: "btn-icon",
											onClick: () => {
												setClientFormData(client);
												setEditingClientId(client.id);
												setIsClientModalOpen(true);
											},
											title: "Edit settings",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 14 })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: "btn-icon",
											style: { color: "var(--danger)" },
											onClick: () => handleDeleteClient(client.id),
											title: "Delete client",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 14 })
										})]
									})
									]
								}, client.id);
							})
						})
						]
					})
					]
				}),
				activeTab === "tasks" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TasksHub, {
					tasks: scopedTasks,
					leads: scopedLeads,
					statuses: STATUSES,
					savedEstimations,
					onOpenEstimationByPhone,
					onUpdateLeadStatus: updateStatus,
					onOpenLeadActivity: openActivityModal,
					onAdvanceLeadFollowUp: advanceFollowUp,
					onRescheduleFollowUp: rescheduleFollowUp,
					onEditLead: openModal,
					onViewLead: handleViewDetails,
					onDeleteLead: deleteLead,
					onAddLead: () => openModal(),
					onSaveTask: handleSaveTask,
					onDeleteTask: handleDeleteTask,
					onToggleTask: handleToggleTask,
					isModalOpen: isTaskModalOpen,
					setIsModalOpen: setIsTaskModalOpen
				}),
				activeTab === "agenda" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgendaCalendar, {
					leads: scopedLeads,
					tasks: scopedTasks,
					statuses: STATUSES,
					onOpenLeadActivity: openActivityModal,
					onUpdateLeadStatus: updateStatus,
					onRescheduleFollowUp: rescheduleFollowUp,
					onAdvanceLeadFollowUp: advanceFollowUp
				})
			]
		}),
			isServerModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				onClick: () => setIsServerModalOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-content",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "2rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-gradient",
							style: {
								fontSize: "1.8rem",
								fontWeight: 600
							},
							children: editingServerId ? "Edit Server Node" : "Add New Server Node"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "btn-icon",
							onClick: () => setIsServerModalOpen(false),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { size: 24 })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleServerFormSubmit,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Server Name" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								type: "text",
								className: "form-control",
								value: serverFormData.name,
								onChange: (e) => setServerFormData({
									...serverFormData,
									name: e.target.value
								}),
								placeholder: "e.g. US-West Backup Server"
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "IP Address" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								type: "text",
								className: "form-control",
								value: serverFormData.ip,
								onChange: (e) => setServerFormData({
									...serverFormData,
									ip: e.target.value
								}),
								placeholder: "e.g. 192.168.1.50"
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Region" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								type: "text",
								className: "form-control",
								value: serverFormData.region,
								onChange: (e) => setServerFormData({
									...serverFormData,
									region: e.target.value
								}),
								placeholder: "e.g. Frankfurt, DE"
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Status" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control",
									value: serverFormData.status,
									onChange: (e) => setServerFormData({
										...serverFormData,
										status: e.target.value
									}),
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Online",
										children: "Online"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Offline",
										children: "Offline"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Maintenance",
										children: "Maintenance"
									})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Uptime Rating" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									className: "form-control",
									value: serverFormData.uptime,
									onChange: (e) => setServerFormData({
										...serverFormData,
										uptime: e.target.value
									}),
									placeholder: "e.g. 99.99%"
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr 1fr",
								gap: "1rem"
							},
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "CPU Usage (%)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: "0",
									max: "100",
									className: "form-control",
									value: serverFormData.cpu,
									onChange: (e) => setServerFormData({
										...serverFormData,
										cpu: parseInt(e.target.value) || 0
									})
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "RAM Usage (%)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: "0",
									max: "100",
									className: "form-control",
									value: serverFormData.ram,
									onChange: (e) => setServerFormData({
										...serverFormData,
										ram: parseInt(e.target.value) || 0
									})
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Disk Usage (%)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: "0",
									max: "100",
									className: "form-control",
									value: serverFormData.disk,
									onChange: (e) => setServerFormData({
										...serverFormData,
										disk: parseInt(e.target.value) || 0
									})
								})]
							})
							]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Bandwidth Capacity" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								className: "form-control",
								value: serverFormData.bandwidth,
								onChange: (e) => setServerFormData({
									...serverFormData,
									bandwidth: e.target.value
								}),
								placeholder: "e.g. 15.2 TB / 25 TB"
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								marginTop: "2rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: () => setIsServerModalOpen(false),
								style: {
									background: "transparent",
									border: "1px solid var(--border)",
									color: "var(--text-main)"
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								children: editingServerId ? "Save Changes" : "Create Node"
							})]
						})
						]
					})]
				})
			}),
			isClientModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				onClick: () => setIsClientModalOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-content",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "2rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-gradient",
							style: {
								fontSize: "1.8rem",
								fontWeight: 600
							},
							children: editingClientId ? "Edit Hosting Service" : "Add New Hosting Client"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "btn-icon",
							onClick: () => setIsClientModalOpen(false),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { size: 24 })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleClientFormSubmit,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Client Name" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								type: "text",
								className: "form-control",
								value: clientFormData.clientName,
								onChange: (e) => setClientFormData({
									...clientFormData,
									clientName: e.target.value
								}),
								placeholder: "e.g. Acme Corporation"
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Domain Name" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								type: "text",
								className: "form-control",
								value: clientFormData.domain,
								onChange: (e) => setClientFormData({
									...clientFormData,
									domain: e.target.value
								}),
								placeholder: "e.g. acme.com"
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Assign Server Node" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								className: "form-control",
								value: clientFormData.serverId,
								onChange: (e) => setClientFormData({
									...clientFormData,
									serverId: e.target.value
								}),
								children: servers.map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("option", {
									value: s.id,
									children: [
										s.name,
										" (",
										s.ip,
										")"
									]
								}, s.id))
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Package Type" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control",
									value: clientFormData.packageType,
									onChange: (e) => setClientFormData({
										...clientFormData,
										packageType: e.target.value
									}),
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Shared Basic",
										children: "Shared Basic"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Shared Enterprise",
										children: "Shared Enterprise"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "VPS Hosting",
										children: "VPS Hosting"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "VPS Business",
										children: "VPS Business"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Cloud Dedicated",
										children: "Cloud Dedicated"
									})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Service Price ($)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: "0",
									className: "form-control",
									value: clientFormData.price,
									onChange: (e) => setClientFormData({
										...clientFormData,
										price: e.target.value
									})
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Billing Cycle" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control",
									value: clientFormData.billingCycle,
									onChange: (e) => setClientFormData({
										...clientFormData,
										billingCycle: e.target.value
									}),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Monthly",
										children: "Monthly"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Yearly",
										children: "Yearly"
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Service Status" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control",
									value: clientFormData.status,
									onChange: (e) => setClientFormData({
										...clientFormData,
										status: e.target.value
									}),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Online",
										children: "Online"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Offline",
										children: "Offline"
									})]
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Registration Date" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									className: "form-control",
									value: clientFormData.registrationDate,
									onChange: (e) => setClientFormData({
										...clientFormData,
										registrationDate: e.target.value
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Expiry Date" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									className: "form-control",
									value: clientFormData.expiryDate,
									onChange: (e) => setClientFormData({
										...clientFormData,
										expiryDate: e.target.value
									})
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								marginTop: "2rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: () => setIsClientModalOpen(false),
								style: {
									background: "transparent",
									border: "1px solid var(--border)",
									color: "var(--text-main)"
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								children: editingClientId ? "Save Changes" : "Setup Hosting"
							})]
						})
						]
					})]
				})
			}),
			activeTab === "voices" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "voices-view-container",
				style: {
					display: "flex",
					flexDirection: "column",
					gap: "2rem"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-card voice-banner-card",
					style: {
						display: "flex",
						alignItems: "center",
						gap: "1.5rem",
						padding: "1.5rem 2rem"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "brand-icon",
						style: {
							flexShrink: 0,
							width: "48px",
							height: "48px",
							borderRadius: "12px"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Mic, { size: 24 })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							style: {
								fontSize: "1.4rem",
								fontWeight: "bold",
								marginBottom: "0.25rem"
							},
							children: "Pre-recorded Voice Message Library"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							style: {
								color: "var(--text-muted)",
								fontSize: "0.9rem"
							},
							children: "Upload pre-recorded MP3/OGG audios, customize labels, and toggle active states. Drag and drop rows to customize button arrangement on the lead profiles."
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "section-title-wrapper",
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "0.75rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Volume2, {
								className: "text-primary",
								size: 20
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Manage Voice Messages" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								style: {
									fontSize: "0.8rem",
									color: "var(--text-muted)"
								},
								children: [voices.length, " Messages Total"]
							}), voices.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "btn",
								onClick: handleDeleteAllVoices,
								style: {
									background: "rgba(239, 68, 68, 0.15)",
									color: "#f87171",
									border: "1px solid rgba(239, 68, 68, 0.3)",
									cursor: "pointer",
									display: "flex",
									alignItems: "center",
									gap: "0.4rem",
									fontSize: "0.78rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 14 }), " Delete All"]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						style: { overflowX: "auto" },
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "modern-table voice-library-table",
							style: { width: "100%" },
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										style: { width: "50px" },
										children: "Order"
									}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Voice Name" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Recording / File" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Description" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										style: { width: "120px" },
										children: "Status"
									}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										style: {
											width: "120px",
											textAlign: "right"
										},
										children: "Actions"
									})
									]
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								children: voices.map((voice, idx) => /* @__PURE__ */(0, import_jsx_runtime.jsxs)("tr", {
									draggable: true,
									onDragStart: (e) => handleVoiceDragStart(e, idx),
									onDragOver: handleVoiceDragOver,
									onDrop: (e) => handleVoiceDrop(e, idx),
									className: "draggable-voice-row",
									style: { cursor: "grab" },
									children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												display: "flex",
												alignItems: "center",
												gap: "0.5rem",
												color: "var(--text-muted)"
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "flex",
													flexDirection: "column",
													gap: "3px"
												},
												children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													style: {
														width: "8px",
														height: "2px",
														background: "var(--text-muted)"
													}
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													style: {
														width: "8px",
														height: "2px",
														background: "var(--text-muted)"
													}
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													style: {
														width: "8px",
														height: "2px",
														background: "var(--text-muted)"
													}
												})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												style: {
													fontSize: "0.85rem",
													fontWeight: "bold"
												},
												children: idx + 1
											})]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											style: { fontSize: "0.95rem" },
											children: voice.name
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											onClick: () => handlePlayVoice(voice),
											style: {
												display: "flex",
												alignItems: "center",
												gap: "0.6rem",
												cursor: "pointer",
												padding: "0.35rem 0.7rem",
												borderRadius: "6px",
												background: playingVoiceId === voice.id ? "rgba(99, 102, 241, 0.15)" : "rgba(255, 255, 255, 0.03)",
												border: playingVoiceId === voice.id ? "1px solid rgba(99, 102, 241, 0.3)" : "1px solid transparent",
												width: "fit-content",
												transition: "all 0.2s ease",
												userSelect: "none"
											},
											className: "audio-preview-badge",
											title: playingVoiceId === voice.id ? "Click to Pause" : "Click to Play Preview",
											onMouseEnter: (e) => {
												if (playingVoiceId !== voice.id) {
													e.currentTarget.style.background = "rgba(255, 255, 255, 0.08)";
													e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)";
												}
											},
											onMouseLeave: (e) => {
												if (playingVoiceId !== voice.id) {
													e.currentTarget.style.background = "rgba(255, 255, 255, 0.03)";
													e.currentTarget.style.borderColor = "transparent";
												}
											},
											children: [playingVoiceId === voice.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "flex",
													alignItems: "center",
													gap: "2px",
													height: "14px",
													width: "12px"
												},
												children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "audio-wave-bar bar-1" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "audio-wave-bar bar-2" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "audio-wave-bar bar-3" })
												]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Volume2, {
												size: 14,
												color: "var(--primary)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												style: {
													fontSize: "0.85rem",
													color: playingVoiceId === voice.id ? "var(--primary)" : "var(--text-muted)",
													fontWeight: playingVoiceId === voice.id ? "600" : "normal"
												},
												children: voice.file || "custom_upload.mp3"
											})]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											style: {
												fontSize: "0.85rem",
												color: "var(--text-muted)"
											},
											children: voice.description || "No description provided"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => {
												setVoices(voices.map((v) => v.id === voice.id ? {
													...v,
													active: !v.active
												} : v));
											},
											className: `status-badge ${voice.active ? "closed" : "dead"}`,
											style: {
												border: "none",
												cursor: "pointer",
												outline: "none"
											},
											children: voice.active ? "Active" : "Inactive"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												display: "flex",
												justifyContent: "flex-end",
												gap: "0.5rem"
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												className: "btn-icon",
												title: "Edit voice details",
												onClick: () => {
													setVoiceFormData({ ...voice });
													setEditingVoiceId(voice.id);
													setIsVoiceModalOpen(true);
												},
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit2, { size: 16 })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												className: "btn-icon",
												title: "Delete voice file",
												onClick: () => handleDeleteVoice(voice.id),
												style: { color: "var(--danger)" },
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 16 })
											})]
										})
									})
									]
								}, voice.id))
							})]
						})
					})]
				})]
			}),
			isCrmAdmin && activeTab === "settings" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "settings-view-container",
				style: {
					display: "flex",
					flexDirection: "column",
					gap: "2rem"
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-card",
					style: {
						display: "flex",
						alignItems: "center",
						gap: "1.5rem",
						padding: "1.5rem 2rem"
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "brand-icon",
						style: {
							flexShrink: 0,
							width: "48px",
							height: "48px",
							borderRadius: "12px"
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Settings, { size: 24 })
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: { flex: 1 },
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							style: {
								fontSize: "1.4rem",
								fontWeight: "bold",
								marginBottom: "0.25rem"
							},
							children: "Preferences & Configuration"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							style: {
								color: "var(--text-muted)",
								fontSize: "0.9rem"
							},
							children: "Manage WhatsApp mode, default lead options, export & import local database backups, and check system status."
						})]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							gap: "0.75rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "btn btn-primary",
							onClick: handleExportBackup,
							style: {
								display: "flex",
								alignItems: "center",
								gap: "0.5rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Share2, { size: 16 }), " Export Backup"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "btn btn-secondary",
							style: {
								display: "flex",
								alignItems: "center",
								gap: "0.5rem",
								cursor: "pointer",
								margin: 0
							},
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 16 }),
								" Restore Data",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "file",
									accept: ".json",
									onChange: handleImportBackup,
									style: { display: "none" }
								})
							]
						})]
					})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						display: "grid",
						gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
						gap: "1.5rem"
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card",
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.25rem"
						},
						children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "0.75rem",
								borderBottom: "1px solid var(--border)",
								paddingBottom: "0.75rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageSquare, {
								className: "text-primary",
								size: 22
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								style: {
									fontSize: "1.15rem",
									fontWeight: 600
								},
								children: "WhatsApp Integration Mode"
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								flexDirection: "column",
								gap: "1rem"
							},
							children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								style: {
									display: "flex",
									alignItems: "flex-start",
									gap: "1rem",
									padding: "1rem",
									borderRadius: "12px",
									border: whatsappMode === "side-panel" ? "2px solid var(--primary)" : "1px solid var(--border)",
									background: whatsappMode === "side-panel" ? "rgba(59, 130, 246, 0.08)" : "rgba(255,255,255,0.02)",
									cursor: "pointer",
									transition: "var(--transition)"
								},
								onClick: () => setWhatsappMode("side-panel"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "radio",
									name: "waMode",
									checked: whatsappMode === "side-panel",
									onChange: () => setWhatsappMode("side-panel"),
									style: { marginTop: "3px" }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											fontWeight: 600,
											color: "var(--text-main)"
										},
										children: "Side Panel Drawer (Embedded Webview)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											fontSize: "0.85rem",
											color: "var(--text-muted)",
											marginTop: "2px"
										},
										children: "Opens WhatsApp Web inside an expandable side panel right inside LeadPro CRM."
									})]
								})]
							}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								style: {
									display: "flex",
									alignItems: "flex-start",
									gap: "1rem",
									padding: "1rem",
									borderRadius: "12px",
									border: whatsappMode === "separate-window" ? "2px solid var(--primary)" : "1px solid var(--border)",
									background: whatsappMode === "separate-window" ? "rgba(59, 130, 246, 0.08)" : "rgba(255,255,255,0.02)",
									cursor: "pointer",
									transition: "var(--transition)"
								},
								onClick: () => setWhatsappMode("separate-window"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "radio",
									name: "waMode",
									checked: whatsappMode === "separate-window",
									onChange: () => setWhatsappMode("separate-window"),
									style: { marginTop: "3px" }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											fontWeight: 600,
											color: "var(--text-main)"
										},
										children: "Separate Desktop Window"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											fontSize: "0.85rem",
											color: "var(--text-muted)",
											marginTop: "2px"
										},
										children: "Launches WhatsApp Web in a dedicated Electron app window for multi-monitor setups."
									})]
								})]
							}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								style: {
									display: "flex",
									alignItems: "flex-start",
									gap: "1rem",
									padding: "1rem",
									borderRadius: "12px",
									border: whatsappMode === "external-browser" ? "2px solid var(--primary)" : "1px solid var(--border)",
									background: whatsappMode === "external-browser" ? "rgba(59, 130, 246, 0.08)" : "rgba(255,255,255,0.02)",
									cursor: "pointer",
									transition: "var(--transition)"
								},
								onClick: () => setWhatsappMode("external-browser"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "radio",
									name: "waMode",
									checked: whatsappMode === "external-browser",
									onChange: () => setWhatsappMode("external-browser"),
									style: { marginTop: "3px" }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											fontWeight: 600,
											color: "var(--text-main)"
										},
										children: "System Default Web Browser"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: {
											fontSize: "0.85rem",
											color: "var(--text-muted)",
											marginTop: "2px"
										},
										children: "Opens WhatsApp Web link in your default system browser tab (Chrome / Safari / Firefox)."
									})]
								})]
							})
							]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "space-between",
								alignItems: "center",
								marginTop: "0.5rem",
								background: "rgba(255,255,255,0.03)",
								padding: "0.75rem 1rem",
								borderRadius: "8px"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								style: {
									fontSize: "0.85rem",
									color: "var(--text-muted)"
								},
								children: ["Current Mode: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									style: { color: "#10b981" },
									children: whatsappMode
								})]
							}), isElectron && ipcRenderer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "btn btn-secondary",
								style: {
									fontSize: "0.8rem",
									padding: "0.4rem 0.8rem"
								},
								onClick: () => {
									if (whatsappMode === "separate-window") ipcRenderer.send("open-whatsapp-window");
									else alert("Side panel is enabled in top header toggles.");
								},
								children: "Open Window"
							})]
						})
						]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card",
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.25rem"
						},
						children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "0.75rem",
								borderBottom: "1px solid var(--border)",
								paddingBottom: "0.75rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, {
								className: "text-primary",
								size: 22
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								style: {
									fontSize: "1.15rem",
									fontWeight: 600
								},
								children: "Application Defaults"
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									marginBottom: "0.5rem",
									fontSize: "0.9rem",
									color: "var(--text-muted)"
								},
								children: "Company / Brand Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								className: "form-control",
								value: companyName,
								onChange: (e) => setCompanyName(e.target.value),
								placeholder: "e.g. LeadPro CRM"
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								style: {
									display: "block",
									marginBottom: "0.5rem",
									fontSize: "0.9rem",
									color: "var(--text-muted)"
								},
								children: "Default Lead Acquisition Source"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								className: "form-control",
								value: defaultSource,
								onChange: (e) => setDefaultSource(e.target.value),
								children: SOURCES.map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
									value: s,
									children: s
								}, s))
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								flexDirection: "column",
								gap: "0.75rem",
								marginTop: "0.5rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								style: {
									display: "flex",
									alignItems: "center",
									justifyContent: "space-between",
									cursor: "pointer"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { fontSize: "0.9rem" },
									children: "Auto-open WhatsApp panel on lead selection"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: autoOpenWhatsapp,
									onChange: (e) => setAutoOpenWhatsapp(e.target.checked),
									style: {
										width: "18px",
										height: "18px",
										cursor: "pointer"
									}
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								style: {
									display: "flex",
									alignItems: "center",
									justifyContent: "space-between",
									cursor: "pointer"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { fontSize: "0.9rem" },
									children: "Enable Audio & Voice Previews"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: notificationSound,
									onChange: (e) => setNotificationSound(e.target.checked),
									style: {
										width: "18px",
										height: "18px",
										cursor: "pointer"
									}
								})]
							})]
						})
						]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card",
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.25rem"
						},
						children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "0.75rem",
								borderBottom: "1px solid var(--border)",
								paddingBottom: "0.75rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.HardDrive, {
								className: "text-primary",
								size: 22
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								style: {
									fontSize: "1.15rem",
									fontWeight: 600
								},
								children: "Backup & Data Storage"
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							style: {
								fontSize: "0.88rem",
								color: "var(--text-muted)"
							},
							children: "Your CRM records (leads, notes, hosting clients, servers, and voice library) are safely stored in local browser storage."
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								flexDirection: "column",
								gap: "0.75rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "btn btn-secondary",
								onClick: handleExportBackup,
								style: {
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									gap: "0.5rem",
									width: "100%"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Share2, { size: 16 }), " Export Complete Database (.json)"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "btn btn-secondary",
								style: {
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									gap: "0.5rem",
									width: "100%",
									cursor: "pointer",
									margin: 0
								},
								children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { size: 16 }),
									" Import & Restore Database (.json)",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "file",
										accept: ".json",
										onChange: handleImportBackup,
										style: { display: "none" }
									})
								]
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								borderTop: "1px solid var(--border)",
								paddingTop: "1rem",
								marginTop: "0.5rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									color: "var(--danger)",
									fontWeight: 600,
									fontSize: "0.9rem",
									marginBottom: "0.5rem"
								},
								children: "Danger Zone"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "btn",
								onClick: handleResetData,
								style: {
									background: "rgba(239, 68, 68, 0.15)",
									color: "#f87171",
									border: "1px solid rgba(239, 68, 68, 0.3)",
									width: "100%",
									cursor: "pointer"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { size: 16 }), " Reset All Storage Data"]
							})]
						})
						]
					}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass-card",
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.25rem"
						},
						children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "0.75rem",
								borderBottom: "1px solid var(--border)",
								paddingBottom: "0.75rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Cpu, {
								className: "text-primary",
								size: 22
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								style: {
									fontSize: "1.15rem",
									fontWeight: 600
								},
								children: "System Diagnostics & Info"
							})]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								flexDirection: "column",
								gap: "0.6rem",
								fontSize: "0.9rem"
							},
							children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									borderBottom: "1px dashed var(--border)",
									paddingBottom: "0.4rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { color: "var(--text-muted)" },
									children: "Environment Platform:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: isElectron ? "Electron Desktop App" : "Browser Web Application" })]
							}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									borderBottom: "1px dashed var(--border)",
									paddingBottom: "0.4rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { color: "var(--text-muted)" },
									children: "Active Leads:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [leads.filter((l) => l.status !== "Dead Lead" && l.status !== "Fake Lead" && l.status !== "Closed").length, " records"] })]
							}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									borderBottom: "1px dashed var(--border)",
									paddingBottom: "0.4rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { color: "var(--text-muted)" },
									children: "Archived Leads:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [leads.filter((l) => l.status === "Dead Lead" || l.status === "Fake Lead" || l.status === "Closed").length, " records"] })]
							}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									borderBottom: "1px dashed var(--border)",
									paddingBottom: "0.4rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { color: "var(--text-muted)" },
									children: "Hosting Clients:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [hostingClients.length, " clients"] })]
							}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									borderBottom: "1px dashed var(--border)",
									paddingBottom: "0.4rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { color: "var(--text-muted)" },
									children: "Voice Recordings:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [voices.length, " files"] })]
							}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									paddingBottom: "0.2rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { color: "var(--text-muted)" },
									children: "Application Version:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "badge",
									style: {
										background: "rgba(59, 130, 246, 0.2)",
										color: "#60a5fa"
									},
									children: "v2.0.0 Stable"
								})]
							})
							]
						}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								marginTop: "auto",
								background: "rgba(16, 185, 129, 0.1)",
								border: "1px solid rgba(16, 185, 129, 0.2)",
								padding: "0.75rem",
								borderRadius: "8px",
								display: "flex",
								alignItems: "center",
								gap: "0.5rem",
								color: "#34d399",
								fontSize: "0.85rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle2, { size: 16 }), " All system services online and operational."]
						})
						]
					})
					]
				})]
			}),
			activeTab === "deals" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DealsHub, {
				deals: scopedDeals,
				onSaveDeal: handleSaveDeal,
				onDeleteDeal: handleDeleteDeal,
				onMoveStage: handleMoveDealStage,
				onCreateQuoteFromDeal: handleCreateQuoteFromDeal,
				isModalOpen: isDealModalOpen,
				setIsModalOpen: setIsDealModalOpen
			}),
			activeTab === "contacts" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContactsHub, {
				contacts: scopedContacts,
				onSaveContact: handleSaveContact,
				onDeleteContact: handleDeleteContact,
				onCreateDealFromContact: handleCreateDealFromContact,
				onOpenWhatsApp: handleOpenWhatsAppTemplateForContact,
				isModalOpen: isContactModalOpen,
				setIsModalOpen: setIsContactModalOpen
			}),
			activeTab === "quotations" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuotationsHub, {
				quotes: scopedQuotes,
				companyName,
				onSaveQuote: handleSaveQuote,
				onDeleteQuote: handleDeleteQuote,
				onOpenWhatsApp: handleOpenWhatsAppTemplateForContact,
				isModalOpen: isQuoteModalOpen,
				setIsModalOpen: setIsQuoteModalOpen
			}),
			activeTab === "automations" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AutomationsHub, {
				automations,
				onToggleAutomation: handleToggleAutomation,
				onRunAutomation: handleRunAutomation,
				onSaveAutomation: handleSaveAutomation,
				onDeleteAutomation: handleDeleteAutomation,
				isModalOpen: isAutoModalOpen,
				setIsModalOpen: setIsAutoModalOpen
			}),
			isModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				onClick: closeModal,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-content",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "2rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-gradient",
							style: {
								fontSize: "1.8rem",
								fontWeight: 600
							},
							children: editingId ? "Edit Lead Details" : "Add New Lead"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "btn-icon",
							onClick: closeModal,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { size: 24 })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Full Name" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								type: "text",
								name: "name",
								className: "form-control",
								value: formData.name,
								onChange: handleInputChange,
								placeholder: "e.g. John Doe"
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1.5rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Phone Number" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									required: true,
									type: "tel",
									name: "phone",
									className: "form-control",
									value: formData.phone,
									onChange: handleInputChange,
									placeholder: "+91 9876543210"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								style: { position: "relative" },
								children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Place / Location" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									name: "place",
									className: "form-control",
									value: formData.place,
									onChange: handleInputChange,
									onFocus: () => setShowSuggestions(true),
									onBlur: () => setTimeout(() => setShowSuggestions(false), 200),
									placeholder: "e.g. Kochi, Kerala",
									autoComplete: "off"
								}),
									showSuggestions && (formData.place || "").trim().length >= 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "autocomplete-dropdown",
										children: isFetchingPlaces ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "suggestion-item loading",
											children: "Loading..."
										}) : placeSuggestions.length > 0 ? placeSuggestions.map((place) => {
											const props = place.properties;
											const displayName = [
												props.name,
												props.city || props.county,
												props.state
											].filter((v, i, a) => v && a.indexOf(v) === i).join(", ");
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "suggestion-item",
												onClick: () => selectPlace(displayName),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, {
													size: 14,
													style: {
														flexShrink: 0,
														marginTop: "2px"
													}
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: displayName })]
											}, props.osm_id || displayName);
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "suggestion-item loading",
											children: "No places found in Kerala"
										})
									})
								]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1.5rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Lead Source" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									name: "source",
									className: "form-control",
									value: formData.source,
									onChange: handleInputChange,
									children: SOURCES.map((src) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
										value: src,
										children: src
									}, src))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Start Date" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									name: "startDate",
									className: "form-control",
									value: formData.startDate,
									onChange: handleInputChange,
									required: true
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1.5rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Pipeline Status" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									name: "status",
									className: "form-control",
									value: formData.status,
									onChange: handleInputChange,
									style: { appearance: "none" },
									children: STATUSES.map((s) => /* @__PURE__ */(0, import_jsx_runtime.jsx)("option", {
										value: s.value,
										children: s.value
									}, s.value))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Follow-up Date" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									name: "followUpDate",
									className: "form-control",
									value: formData.followUpDate,
									onChange: handleInputChange
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Internal Notes" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								name: "notes",
								className: "form-control",
								value: formData.notes,
								onChange: handleInputChange,
								placeholder: "Add any special requirements or notes here..."
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								marginTop: "2rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: closeModal,
								style: {
									background: "transparent",
									border: "1px solid var(--border)",
									color: "var(--text-main)"
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								children: editingId ? "Save Changes" : "Create Lead"
							})]
						})
						]
					})]
				})
			}),
			isVoiceModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				onClick: () => setIsVoiceModalOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-content",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "2rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-gradient",
							style: {
								fontSize: "1.8rem",
								fontWeight: 600
							},
							children: editingVoiceId ? "Edit Voice File" : "Add New Voice Recording"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "btn-icon",
							onClick: () => setIsVoiceModalOpen(false),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { size: 24 })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleVoiceFormSubmit,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Voice Message Name" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								type: "text",
								className: "form-control",
								value: voiceFormData.name,
								onChange: (e) => setVoiceFormData({
									...voiceFormData,
									name: e.target.value
								}),
								placeholder: "e.g. Follow-up Call 1"
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Audio Selection Mode" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									borderBottom: "1px solid var(--border)",
									marginBottom: "1.25rem",
									gap: "1rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setActiveVoiceTab("upload"),
									style: {
										background: "transparent",
										border: "none",
										borderBottom: activeVoiceTab === "upload" ? "2px solid var(--primary)" : "none",
										color: activeVoiceTab === "upload" ? "var(--primary)" : "var(--text-muted)",
										padding: "0.5rem 1rem",
										fontWeight: 600,
										cursor: "pointer",
										fontSize: "0.9rem",
										transition: "all 0.2s"
									},
									children: "Upload File"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setActiveVoiceTab("record"),
									style: {
										background: "transparent",
										border: "none",
										borderBottom: activeVoiceTab === "record" ? "2px solid var(--primary)" : "none",
										color: activeVoiceTab === "record" ? "var(--primary)" : "var(--text-muted)",
										padding: "0.5rem 1rem",
										fontWeight: 600,
										cursor: "pointer",
										fontSize: "0.9rem",
										transition: "all 0.2s"
									},
									children: "Record Voice"
								})]
							}),
								activeVoiceTab === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "audio-file-uploader-box",
									style: {
										border: "2px dashed var(--border)",
										borderRadius: "8px",
										padding: "1.5rem",
										textAlign: "center",
										background: "rgba(0,0,0,0.1)",
										position: "relative",
										cursor: "pointer"
									},
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "file",
										accept: ".mp3,.ogg,.m4a,.aac",
										onChange: (e) => {
											const file = e.target.files[0];
											if (file) {
												if (file.name.split(".").pop().toLowerCase() === "wav") {
													alert("WhatsApp Web does not support playing WAV files natively inside chats. Please convert your file to MP3 or M4A before uploading.");
													return;
												}
												const reader = new FileReader();
												reader.onload = (event) => {
													setVoiceFormData({
														...voiceFormData,
														file: file.name,
														fileData: event.target.result
													});
												};
												reader.readAsDataURL(file);
											}
										},
										style: {
											position: "absolute",
											top: 0,
											left: 0,
											right: 0,
											bottom: 0,
											opacity: 0,
											cursor: "pointer"
										}
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Mic, {
										size: 32,
										color: "var(--primary)",
										style: { marginBottom: "0.5rem" }
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										style: {
											fontSize: "0.9rem",
											color: "var(--text-main)",
											margin: 0
										},
										children: voiceFormData.file ? `Selected file: ${voiceFormData.file}` : "Click here or drag-and-drop an audio file"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										style: {
											fontSize: "0.75rem",
											color: "var(--text-muted)",
											marginTop: "4px"
										},
										children: "Supported formats: MP3, M4A, OGG, AAC (max size 5MB)"
									})
									]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "audio-file-uploader-box",
									style: {
										border: "2px dashed var(--border)",
										borderRadius: "8px",
										padding: "1.5rem",
										textAlign: "center",
										background: "rgba(0,0,0,0.1)",
										display: "flex",
										flexDirection: "column",
										alignItems: "center",
										justifyContent: "center",
										gap: "0.75rem",
										minHeight: "145px"
									},
									children: isRecording ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mic-recording-pulse",
											style: {
												width: "56px",
												height: "56px",
												borderRadius: "50%",
												background: "rgba(239, 68, 68, 0.2)",
												display: "flex",
												alignItems: "center",
												justifyContent: "center"
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Mic, {
												size: 24,
												color: "#ef4444"
											})
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											style: {
												fontSize: "1.4rem",
												fontWeight: 600,
												fontFamily: "monospace",
												color: "#ef4444"
											},
											children: formatRecordingTime(recordingSeconds)
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: stopRecording,
											className: "btn",
											style: {
												background: "#ef4444",
												color: "#fff",
												border: "none",
												padding: "6px 16px",
												borderRadius: "4px",
												cursor: "pointer",
												fontWeight: 600
											},
											children: "Stop Recording"
										})
										]
									}) : recordedUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											style: {
												display: "flex",
												alignItems: "center",
												justifyContent: "center",
												width: "100%"
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("audio", {
												src: recordedUrl,
												controls: true,
												style: {
													borderRadius: "8px",
													maxHeight: "40px",
													width: "240px"
												}
											})
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											style: {
												fontSize: "0.85rem",
												color: "#34d399",
												margin: 0,
												fontWeight: 600
											},
											children: "✓ Audio Recorded Successfully!"
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											style: {
												display: "flex",
												gap: "0.5rem",
												marginTop: "4px"
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: startRecording,
												className: "btn",
												style: {
													background: "transparent",
													border: "1px solid var(--border)",
													color: "var(--text-main)",
													padding: "4px 12px",
													fontSize: "0.8rem"
												},
												children: "Record Again"
											})
										})
										]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Mic, {
											size: 32,
											color: "var(--primary)"
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											style: {
												fontSize: "0.85rem",
												color: "var(--text-muted)",
												margin: 0
											},
											children: "Click below to start recording using your microphone."
										}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: startRecording,
											className: "btn btn-primary",
											style: {
												padding: "6px 16px",
												borderRadius: "4px",
												cursor: "pointer",
												fontWeight: 600
											},
											children: "Start Recording"
										})
										]
									})
								})
							]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Voice Description (Optional)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								className: "form-control",
								value: voiceFormData.description,
								onChange: (e) => setVoiceFormData({
									...voiceFormData,
									description: e.target.value
								}),
								placeholder: "Brief summary of when to use this voice message...",
								style: { minHeight: "80px" }
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "form-group",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								style: {
									display: "flex",
									alignItems: "center",
									gap: "8px",
									cursor: "pointer"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: voiceFormData.active,
									onChange: (e) => setVoiceFormData({
										...voiceFormData,
										active: e.target.checked
									}),
									style: {
										width: "18px",
										height: "18px",
										accentColor: "var(--primary)"
									}
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Activate this voice file" })]
							})
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								marginTop: "2rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: () => setIsVoiceModalOpen(false),
								style: {
									background: "transparent",
									border: "1px solid var(--border)",
									color: "var(--text-main)"
								},
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								children: editingVoiceId ? "Save Changes" : "Register Voice"
							})]
						})
						]
					})]
				})
			}),
			isDirectSendModalOpen && directSendVoice && directSendLead && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				onClick: () => setIsDirectSendModalOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-content",
					onClick: (e) => e.stopPropagation(),
					style: { maxWidth: "500px" },
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "1.5rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "0.75rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									background: "rgba(16, 185, 129, 0.1)",
									borderRadius: "8px",
									width: "36px",
									height: "36px",
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									color: "#10b981"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Mic, { size: 20 })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-gradient",
								style: {
									fontSize: "1.4rem",
									fontWeight: 600,
									margin: 0
								},
								children: "Voice Clip Ready!"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "btn-icon",
							onClick: () => setIsDirectSendModalOpen(false),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { size: 20 })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							flexDirection: "column",
							gap: "1.25rem"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								background: "rgba(255, 255, 255, 0.02)",
								border: "1px solid var(--border)",
								borderRadius: "8px",
								padding: "1rem",
								fontSize: "0.9rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									marginBottom: "0.5rem"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { color: "var(--text-muted)" },
									children: "Recipient:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
									style: { color: "var(--text-main)" },
									children: [
										directSendLead.name,
										" (",
										directSendLead.phone,
										")"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { color: "var(--text-muted)" },
									children: "Audio File:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									style: { color: "var(--primary)" },
									children: directSendVoice.file || `${directSendVoice.name}.mp3`
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								flexDirection: "column",
								gap: "1rem"
							},
							children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								style: {
									margin: 0,
									fontSize: "0.95rem",
									fontWeight: 600
								},
								children: "How to send direct voice clip:"
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									gap: "0.75rem",
									alignItems: "flex-start"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										background: "rgba(var(--primary-rgb, 99, 102, 241), 0.1)",
										color: "var(--primary)",
										borderRadius: "50%",
										width: "24px",
										height: "24px",
										display: "flex",
										alignItems: "center",
										justifyContent: "center",
										fontSize: "0.85rem",
										fontWeight: "bold",
										flexShrink: 0,
										marginTop: "2px"
									},
									children: "1"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										style: {
											display: "block",
											fontSize: "0.9rem",
											marginBottom: "0.15rem"
										},
										children: "File Downloaded"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										style: {
											fontSize: "0.85rem",
											color: "var(--text-muted)"
										},
										children: "The voice message has been automatically downloaded as a file to your local machine."
									})]
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									gap: "0.75rem",
									alignItems: "flex-start"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										background: "rgba(var(--primary-rgb, 99, 102, 241), 0.1)",
										color: "var(--primary)",
										borderRadius: "50%",
										width: "24px",
										height: "24px",
										display: "flex",
										alignItems: "center",
										justifyContent: "center",
										fontSize: "0.85rem",
										fontWeight: "bold",
										flexShrink: 0,
										marginTop: "2px"
									},
									children: "2"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										style: {
											display: "block",
											fontSize: "0.9rem",
											marginBottom: "0.15rem"
										},
										children: "Paste / Drop into WhatsApp"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										style: {
											fontSize: "0.85rem",
											color: "var(--text-muted)"
										},
										children: [
											"Go to the newly opened WhatsApp tab. Press ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Cmd+V / Ctrl+V" }),
											" to paste the file, OR drag the downloaded file from the browser downloads bar and drop it directly into the chat box."
										]
									})]
								})]
							}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									gap: "0.75rem",
									alignItems: "flex-start"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										background: "rgba(var(--primary-rgb, 99, 102, 241), 0.1)",
										color: "var(--primary)",
										borderRadius: "50%",
										width: "24px",
										height: "24px",
										display: "flex",
										alignItems: "center",
										justifyContent: "center",
										fontSize: "0.85rem",
										fontWeight: "bold",
										flexShrink: 0,
										marginTop: "2px"
									},
									children: "3"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										style: {
											display: "block",
											fontSize: "0.9rem",
											marginBottom: "0.15rem"
										},
										children: "Press Send"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										style: {
											fontSize: "0.85rem",
											color: "var(--text-muted)"
										},
										children: "Once the audio file attaches in WhatsApp, press send to complete!"
									})]
								})]
							})
							]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								background: "rgba(16, 185, 129, 0.05)",
								border: "1px dashed #10b981",
								borderRadius: "8px",
								padding: "0.75rem 1rem",
								fontSize: "0.8rem",
								color: "#34d399",
								display: "flex",
								alignItems: "center",
								gap: "0.5rem",
								marginTop: "0.5rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Volume2, { size: 16 }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pro Tip: You can also drag the voice buttons on this page directly into WhatsApp Web to attach!" })]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								marginTop: "1rem"
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn btn-primary",
								onClick: () => setIsDirectSendModalOpen(false),
								style: { width: "100%" },
								children: "Got it, I've Sent the Voice Clip!"
							})
						})
						]
					})]
				})
			}),
			isElectron && whatsappMode === "side-panel" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "whatsapp-sidebar-panel",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					style: {
						background: "var(--bg-sidebar)",
						borderBottom: "1px solid var(--border)",
						padding: "0.75rem 1rem",
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						fontSize: "0.85rem",
						userSelect: "none"
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							fontWeight: 600
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Volume2, {
							size: 16,
							className: "text-primary"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "WhatsApp Web Integration" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: "0.5rem"
						},
						children: [
							whatsappStatusText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								style: {
									background: "rgba(16, 185, 129, 0.1)",
									color: "#34d399",
									padding: "2px 8px",
									borderRadius: "12px",
									fontSize: "0.75rem",
									fontWeight: 600
								},
								children: whatsappStatusText
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setWhatsappMode("separate-window");
									ipcRenderer.send("open-whatsapp-window");
								},
								title: "Open in Separate Window",
								style: {
									background: "transparent",
									border: "none",
									color: "var(--text-muted)",
									cursor: "pointer",
									display: "flex",
									alignItems: "center",
									padding: "2px"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ExternalLink, { size: 16 })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setWhatsappMode("hidden"),
								title: "Collapse Sidebar",
								style: {
									background: "transparent",
									border: "none",
									color: "var(--text-muted)",
									cursor: "pointer",
									display: "flex",
									alignItems: "center",
									padding: "2px"
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { size: 16 })
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "whatsapp-webview-container",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("webview", {
						ref: webviewRefCallback,
						id: "whatsapp-webview",
						src: "https://web.whatsapp.com/",
						useragent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
						style: {
							width: "100%",
							height: "100%",
							border: "none"
						},
						partition: "persist:whatsapp"
					})
				})]
			}),
			isActivityModalOpen && activityLead && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				onClick: () => setIsActivityModalOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-content",
					onClick: (e) => e.stopPropagation(),
					style: {
						maxWidth: "660px",
						width: "95%",
						padding: "0",
						overflow: "hidden",
						borderRadius: "18px"
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								background: "linear-gradient(135deg, #1e2948 0%, #2a3a66 100%)",
								padding: "1.25rem 1.5rem",
								display: "flex",
								justifyContent: "space-between",
								alignItems: "center",
								gap: "1rem"
							},
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: { display: "flex", alignItems: "center", gap: "0.9rem" },
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											style: {
												width: "46px",
												height: "46px",
												borderRadius: "12px",
												background: "linear-gradient(135deg, #4f6ef7, #6366f1)",
												color: "#ffffff",
												fontWeight: 700,
												fontSize: "1.05rem",
												display: "flex",
												alignItems: "center",
												justifyContent: "center",
												flexShrink: 0,
												boxShadow: "0 4px 12px rgba(79, 110, 247, 0.35)"
											},
											children: (activityLead.name || "LD").substring(0, 2).toUpperCase()
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: { display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" },
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
															style: {
																fontSize: "1.2rem",
																fontWeight: 700,
																color: "#ffffff",
																margin: 0
															},
															children: activityLead.name
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															style: {
																fontSize: "0.7rem",
																fontWeight: 600,
																padding: "2px 8px",
																borderRadius: "9999px",
																background: "rgba(255, 255, 255, 0.14)",
																color: "#e2e8f0"
															},
															children: activityLead.status
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: {
														fontSize: "0.8rem",
														color: "#cbd5e1",
														marginTop: "3px",
														display: "flex",
														alignItems: "center",
														gap: "0.75rem",
														flexWrap: "wrap"
													},
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															style: { display: "inline-flex", alignItems: "center", gap: "4px" },
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Phone, { size: 12 }), activityLead.phone]
														}),
														activityLead.place && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															style: { display: "inline-flex", alignItems: "center", gap: "4px" },
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { size: 12 }), activityLead.place]
														})
													]
												})
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: { display: "flex", alignItems: "center", gap: "0.45rem" },
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
											href: `tel:${activityLead.phone}`,
											title: "Call Customer",
											style: {
												width: "34px",
												height: "34px",
												borderRadius: "9px",
												background: "rgba(255,255,255,0.12)",
												color: "#ffffff",
												display: "inline-flex",
												alignItems: "center",
												justifyContent: "center"
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneCall, { size: 16 })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
											href: `https://wa.me/${(activityLead.phone || "").replace(/[^0-9]/g, "")}`,
											target: "_blank",
											rel: "noreferrer",
											title: "Open WhatsApp",
											style: {
												width: "34px",
												height: "34px",
												borderRadius: "9px",
												background: "rgba(34, 197, 94, 0.22)",
												color: "#86efac",
												display: "inline-flex",
												alignItems: "center",
												justifyContent: "center"
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MessageCircle, { size: 16 })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setIsActivityModalOpen(false),
											style: {
												width: "34px",
												height: "34px",
												borderRadius: "9px",
												border: "none",
												background: "rgba(255,255,255,0.1)",
												color: "#ffffff",
												cursor: "pointer",
												display: "inline-flex",
												alignItems: "center",
												justifyContent: "center"
											},
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { size: 18 })
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSaveActivity,
							style: { padding: "1.4rem 1.5rem 1.5rem", background: "#ffffff" },
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "form-group",
									style: { marginBottom: "1.1rem" },
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											style: { fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "#475569", marginBottom: "0.5rem" },
											children: "Interaction Channel"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											style: {
												display: "grid",
												gridTemplateColumns: "repeat(4, 1fr)",
												gap: "0.6rem"
											},
											children: [
												{ id: "call", label: "Phone Call", icon: import_lucide_react.PhoneCall, accent: "#4361ee" },
												{ id: "whatsapp", label: "WhatsApp", icon: import_lucide_react.MessageCircle, accent: "#16a34a" },
												{ id: "meeting", label: "Meeting", icon: import_lucide_react.Users, accent: "#7c3aed" },
												{ id: "note", label: "Internal Note", icon: import_lucide_react.FileText, accent: "#d97706" }
											].map((item) => {
												const active = activityForm.type === item.id;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setActivityForm((prev) => ({ ...prev, type: item.id })),
													style: {
														display: "flex",
														flexDirection: "column",
														alignItems: "center",
														justifyContent: "center",
														gap: "5px",
														padding: "0.65rem 0.5rem",
														borderRadius: "11px",
														border: active ? `2px solid ${item.accent}` : "1px solid #e2e8f0",
														background: active ? `${item.accent}12` : "#f8fafc",
														color: active ? item.accent : "#475569",
														fontSize: "0.78rem",
														fontWeight: active ? 700 : 500,
														cursor: "pointer",
														transition: "all 0.15s ease"
													},
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, { size: 17 }),
														item.label
													]
												}, item.id);
											})
										})
									]
								}),
								activityForm.type === "call" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "form-group",
									style: { marginBottom: "1.1rem" },
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											style: { fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "#475569", marginBottom: "0.5rem" },
											children: "Call Outcome"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											style: { display: "flex", flexWrap: "wrap", gap: "0.45rem" },
											children: [
												{ value: "Answered", label: "✓ Answered & Discussed" },
												{ value: "No Answer", label: "No Answer / Ringing" },
												{ value: "Busy", label: "Busy / Call Back" },
												{ value: "Voicemail", label: "Left Voicemail" },
												{ value: "Rejected", label: "Call Rejected" }
											].map((opt) => {
												const active = activityForm.outcome === opt.value;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setActivityForm((prev) => ({ ...prev, outcome: opt.value })),
													style: {
														padding: "6px 12px",
														borderRadius: "9999px",
														fontSize: "0.78rem",
														fontWeight: 600,
														cursor: "pointer",
														border: active ? "1.5px solid #4361ee" : "1px solid #cbd5e1",
														background: active ? "#4361ee" : "#ffffff",
														color: active ? "#ffffff" : "#334155",
														transition: "all 0.14s ease"
													},
													children: opt.label
												}, opt.value);
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "form-group",
									style: { marginBottom: "1.1rem" },
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem", flexWrap: "wrap", gap: "6px" },
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													style: { fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "#475569", margin: 0 },
													children: "Discussion Summary / Notes"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: { display: "flex", flexWrap: "wrap", gap: "4px" },
													children: [
														"Requirement discussed",
														"Quote sent on WhatsApp",
														"Call back later",
														"Not reachable",
														"Interested — Ready to order",
														"Asked for site visit / measurement",
														"Needs quotation & price list",
														"Needs door / window size confirmation",
														"Comparing price with competitor",
														"Budget issue — Follow up",
														"Site under construction — Need later",
														"Confirmed order / Advance soon",
														"Not interested",
														"Wrong number"
													].map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => setActivityForm((prev) => ({
															...prev,
															notes: prev.notes ? `${prev.notes} • ${tpl}` : tpl
														})),
														style: {
															fontSize: "0.7rem",
															padding: "2px 8px",
															borderRadius: "6px",
															border: "1px solid #e2e8f0",
															background: "#f1f5f9",
															color: "#334155",
															cursor: "pointer",
															fontWeight: 500
														},
														children: `+ ${tpl}`
													}, tpl))
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											className: "form-control",
											rows: "3",
											placeholder: "Type call notes, customer requirement, or next steps...",
											value: activityForm.notes,
											onChange: (e) => setActivityForm((prev) => ({
												...prev,
												notes: e.target.value
											})),
											style: { minHeight: "82px", fontSize: "0.9rem" }
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "form-group",
									style: { marginBottom: "1.1rem" },
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											style: { fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "#475569", marginBottom: "0.5rem" },
											children: "Update Pipeline Status"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											style: { display: "flex", flexWrap: "wrap", gap: "0.45rem" },
											children: STATUSES.map((s) => {
												const active = activityForm.status === s.value;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setActivityForm((prev) => ({ ...prev, status: s.value })),
													className: `status-badge ${s.color}`,
													style: {
														cursor: "pointer",
														padding: "5px 12px",
														fontSize: "0.78rem",
														outline: active ? "2px solid #4361ee" : "none",
														outlineOffset: "1px",
														fontWeight: active ? 700 : 500,
														opacity: active ? 1 : 0.72,
														transform: active ? "scale(1.03)" : "none",
														transition: "all 0.14s ease"
													},
													children: active ? `✓ ${s.value}` : s.value
												}, s.value);
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "form-group",
									style: {
										marginBottom: "1.1rem",
										background: "#f8fafc",
										border: "1px solid #e2e8f0",
										borderRadius: "10px",
										padding: "0.75rem 0.95rem"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												display: "flex",
												justifyContent: "space-between",
												alignItems: "center",
												flexWrap: "wrap",
												gap: "0.5rem",
												marginBottom: "0.55rem"
											},
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													style: { fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "#475569", margin: 0 },
													children: "Task & Follow-up Details"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: { display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" },
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															style: { fontSize: "0.76rem", color: "#64748b", fontWeight: 600 },
															children: [
																"Start: ",
																activityLead.startDate || activityLead.date || "—"
															]
														}),
														(() => {
															const fStatus = getFollowUpStatus(activityForm.followUpDate || activityLead.followUpDate);
															return fStatus ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																style: {
																	backgroundColor: fStatus.bg,
																	color: fStatus.color,
																	padding: "2px 7px",
																	borderRadius: "5px",
																	fontSize: "0.7rem",
																	fontWeight: 700
																},
																children: fStatus.label === "Overdue" && fStatus.days ? `Overdue (${fStatus.days}d)` : fStatus.label
															}) : null;
														})()
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: { display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" },
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													style: { fontSize: "0.8rem", fontWeight: 600, color: "#334155", whiteSpace: "nowrap" },
													children: (activityLead.followUpStage || 0) >= 7
														? "Final Follow-up Completed"
														: activityLead.followUpStage === 6
															? "Final Follow-up:"
															: [
																"Follow-up ",
																activityLead.followUpStage !== void 0 ? activityLead.followUpStage + 1 : 1,
																":"
															]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "date",
													className: "form-control",
													style: { flex: "1 1 170px", padding: "0.45rem 0.75rem", background: "#ffffff" },
													value: activityForm.followUpDate,
													onChange: (e) => setActivityForm((prev) => ({
														...prev,
														followUpDate: e.target.value
													}))
												}),
												[
													{ label: "Today", days: 0 },
													{ label: "Tomorrow", days: 1 },
													{ label: "+3 Days", days: 3 },
													{ label: "+7 Days", days: 7 }
												].map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														const d = new Date();
														d.setDate(d.getDate() + preset.days);
														const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
														setActivityForm((prev) => ({ ...prev, followUpDate: iso }));
													},
													style: {
														padding: "6px 10px",
														borderRadius: "8px",
														border: "1px solid #cbd5e1",
														background: "#ffffff",
														color: "#334155",
														fontSize: "0.75rem",
														fontWeight: 600,
														cursor: "pointer"
													},
													children: preset.label
												}, preset.label))
											]
										}),
										(() => {
											const relatedTasks = (tasks || []).filter((t) => activityLead.name && (t.relatedTo || "").trim().toLowerCase() === activityLead.name.trim().toLowerCase());
											if (relatedTasks.length === 0) return null;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: { marginTop: "0.65rem", paddingTop: "0.55rem", borderTop: "1px solid #e2e8f0" },
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														style: { fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", color: "#64748b", marginBottom: "0.35rem" },
														children: `Linked Tasks (${relatedTasks.length})`
													}),
													relatedTasks.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														style: {
															display: "flex",
															justifyContent: "space-between",
															alignItems: "center",
															gap: "0.5rem",
															fontSize: "0.78rem",
															padding: "3px 0",
															color: "#1e293b"
														},
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																style: { fontWeight: 500, textDecoration: t.status === "Completed" ? "line-through" : "none" },
																children: t.title
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																style: { fontSize: "0.72rem", color: "#64748b", whiteSpace: "nowrap" },
																children: [t.dueDate || "No date", " • ", t.status || "Pending"]
															})
														]
													}, t.id))
												]
											});
										})()
									]
								}),
								(activityLead.history || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										background: "#f8fafc",
										border: "1px solid #e2e8f0",
										borderRadius: "10px",
										padding: "0.75rem 0.95rem",
										marginBottom: "1.1rem"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											style: {
												display: "flex",
												justifyContent: "space-between",
												alignItems: "center",
												marginBottom: "0.5rem"
											},
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: { fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", color: "#475569", letterSpacing: "0.04em" },
													children: `Recent Activity History (${(activityLead.history || []).length})`
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setIsActivityHistoryExpanded((prev) => !prev),
													style: {
														display: "inline-flex",
														alignItems: "center",
														gap: "4px",
														padding: "3px 10px",
														borderRadius: "6px",
														border: "1px solid #cbd5e1",
														background: isActivityHistoryExpanded ? "#4361ee" : "#ffffff",
														color: isActivityHistoryExpanded ? "#ffffff" : "#334155",
														fontSize: "0.72rem",
														fontWeight: 600,
														cursor: "pointer"
													},
													children: [
														isActivityHistoryExpanded
															? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ChevronUp, { size: 13 })
															: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ChevronDown, { size: 13 }),
														isActivityHistoryExpanded ? "Collapse" : "Expand Full History"
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											style: {
												maxHeight: isActivityHistoryExpanded ? "340px" : "115px",
												overflowY: "auto",
												paddingRight: "4px",
												transition: "max-height 0.2s ease"
											},
											children: (activityLead.history || []).map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												style: {
													display: "flex",
													justifyContent: "space-between",
													alignItems: "flex-start",
													gap: "0.75rem",
													fontSize: "0.8rem",
													color: "#1e293b",
													padding: "6px 0",
													borderTop: "1px solid #e2e8f0"
												},
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														style: { flex: 1, minWidth: 0 },
														children: [
															isActivityHistoryExpanded && h.type && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																style: {
																	display: "inline-block",
																	fontSize: "0.66rem",
																	fontWeight: 700,
																	textTransform: "uppercase",
																	padding: "1px 6px",
																	borderRadius: "4px",
																	background: "#e0e7ff",
																	color: "#3730a3",
																	marginRight: "6px"
																},
																children: h.type
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																style: isActivityHistoryExpanded
																	? { whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.45 }
																	: { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
																children: h.text || h.title
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														style: { color: "#64748b", flexShrink: 0, fontSize: "0.72rem", fontWeight: 500 },
														children: h.date
													})
												]
											}, h.id))
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										justifyContent: "flex-end",
										gap: "0.75rem",
										paddingTop: "0.75rem",
										borderTop: "1px solid #e2e8f0"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "btn btn-secondary",
											onClick: () => setIsActivityModalOpen(false),
											children: "Cancel"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "submit",
											className: "btn btn-primary",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle2, { size: 16 }), " Save Activity Record"]
										})
									]
								})
							]
						})
					]
				})
			}),
			isEditHistoryModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "modal-overlay",
				onClick: () => setIsEditHistoryModalOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "modal-content",
					onClick: (e) => e.stopPropagation(),
					style: { maxWidth: "500px" },
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "1.5rem"
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-gradient",
							style: {
								fontSize: "1.5rem",
								fontWeight: 600
							},
							children: "Edit Activity Entry"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "btn-icon",
							onClick: () => setIsEditHistoryModalOpen(false),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { size: 20 })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSaveHistoryItem,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Activity Title" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								className: "form-control",
								value: editingHistoryForm.title,
								onChange: (e) => setEditingHistoryForm((prev) => ({
									...prev,
									title: e.target.value
								})),
								required: true
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "1rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Type" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: "form-control",
									value: editingHistoryForm.type,
									onChange: (e) => setEditingHistoryForm((prev) => ({
										...prev,
										type: e.target.value
									})),
									children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "call",
										children: "Phone Call"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "whatsapp",
										children: "WhatsApp Note"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "note",
										children: "Internal Note"
									}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "system",
										children: "System Event"
									})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "form-group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Date" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									className: "form-control",
									value: editingHistoryForm.date,
									onChange: (e) => setEditingHistoryForm((prev) => ({
										...prev,
										date: e.target.value
									})),
									required: true
								})]
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "form-group",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Note / Description" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								className: "form-control",
								rows: "3",
								value: editingHistoryForm.text,
								onChange: (e) => setEditingHistoryForm((prev) => ({
									...prev,
									text: e.target.value
								})),
								required: true
							})]
						}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "flex-end",
								gap: "1rem",
								marginTop: "1.5rem"
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn btn-secondary",
								onClick: () => setIsEditHistoryModalOpen(false),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "btn btn-primary",
								children: "Save Changes"
							})]
						})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandBar, {
				isOpen: isCommandBarOpen,
				onClose: () => setIsCommandBarOpen(false),
				leads: scopedLeads,
				deals: scopedDeals,
				contacts: scopedContacts,
				tasks: scopedTasks,
				quotes: scopedQuotes,
				onSelectLead: (id) => {
					setSelectedLeadId(id);
					setActiveTab("lead-details");
				},
				onNavigateTab: (tab) => setActiveTab(tab)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppTemplatesModal, {
				isOpen: isWATemplatesOpen,
				onClose: () => setIsWATemplatesOpen(false),
				templates: whatsappTemplates,
				onSaveTemplate: handleSaveWATemplate,
				onDeleteTemplate: handleDeleteWATemplate,
				onSendWhatsApp: (phone, name, text) => {
					handleDispatchWhatsApp(phone, text);
				},
				targetContact: waTargetContact,
				companyName
			})
		]
	});
}

export default App;
