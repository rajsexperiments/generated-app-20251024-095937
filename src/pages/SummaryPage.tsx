import React, { useEffect, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart3, Package, ScanLine, Inbox, RefreshCw, ArrowUpDown } from 'lucide-react';
import { useInventoryStore } from '@/hooks/use-inventory';
import { Toaster } from '@/components/ui/sonner';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { InventorySummaryItem } from '@shared/types';
const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 100 } },
};
type SortKey = keyof InventorySummaryItem;
type SortDirection = 'ascending' | 'descending';
const ITEMS_PER_PAGE = 10;
export function SummaryPage() {
  const { t } = useTranslation();
  const summary = useInventoryStore((state) => state.summary);
  const loadingSummary = useInventoryStore((state) => state.loadingSummary);
  const fetchSummary = useInventoryStore((state) => state.fetchSummary);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection } | null>({ key: 'count', direction: 'descending' });
  const [currentPage, setCurrentPage] = useState(1);
  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);
  const filteredAndSortedSummary = useMemo(() => {
    let filtered = summary.filter(item =>
      item.productName.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (sortConfig !== null) {
      filtered.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return filtered;
  }, [summary, searchTerm, sortConfig]);
  const totalPages = Math.ceil(filteredAndSortedSummary.length / ITEMS_PER_PAGE);
  const paginatedSummary = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredAndSortedSummary.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredAndSortedSummary, currentPage]);
  const requestSort = (key: SortKey) => {
    let direction: SortDirection = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };
  const { totalItems, uniqueProducts } = useMemo(() => {
    const total = summary.reduce((acc, item) => acc + item.count, 0);
    return { totalItems: total, uniqueProducts: summary.length };
  }, [summary]);
  const renderKPIs = () => {
    if (loadingSummary && summary.length === 0) {
      return (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      );
    }
    return (
      <motion.div className="grid gap-4 md:grid-cols-2" initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
        <motion.div variants={itemVariants}>
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">{t('summary.kpi.totalItems')}</CardTitle><ScanLine className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{totalItems}</div></CardContent></Card>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">{t('summary.kpi.uniqueProducts')}</CardTitle><Package className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{uniqueProducts}</div></CardContent></Card>
        </motion.div>
      </motion.div>
    );
  };
  const renderSummaryTable = () => {
    if (loadingSummary && summary.length === 0) {
      return <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>;
    }
    if (summary.length === 0) {
      return (
        <div className="text-center py-16 col-span-full"><Inbox className="mx-auto h-12 w-12 text-muted-foreground" /><h3 className="mt-4 text-lg font-semibold">{t('summary.empty.title')}</h3><p className="mt-1 text-sm text-muted-foreground">{t('summary.empty.description')}</p></div>
      );
    }
    return (
      <div className="space-y-4">
        <Input placeholder={t('summary.searchPlaceholder')} value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }} className="max-w-sm" />
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('productName')}>
                  <div className="flex items-center gap-2">{t('summary.table.product')} <ArrowUpDown className="h-4 w-4" /></div>
                </TableHead>
                <TableHead className="cursor-pointer hover:bg-muted text-right" onClick={() => requestSort('count')}>
                  <div className="flex items-center justify-end gap-2">{t('summary.table.count')} <ArrowUpDown className="h-4 w-4" /></div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedSummary.map((item) => (
                <TableRow key={item.productId}>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell className="text-right font-bold text-lg">{item.count}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{t('summary.pagination.pageInfo', { currentPage, totalPages })}</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>{t('summary.pagination.previous')}</Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>{t('summary.pagination.next')}</Button>
          </div>
        </div>
      </div>
    );
  };
  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 lg:py-12">
        <div className="space-y-8">
          <header className="space-y-2"><h1 className="text-4xl font-bold tracking-tight">{t('summary.title')}</h1><p className="text-lg text-muted-foreground">{t('summary.description')}</p></header>
          {renderKPIs()}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5" /><span>{t('summary.cardTitle')}</span></CardTitle>
              <Button variant="outline" size="sm" onClick={fetchSummary} disabled={loadingSummary}><RefreshCw className={`mr-2 h-4 w-4 ${loadingSummary ? 'animate-spin' : ''}`} />{t('summary.refresh')}</Button>
            </CardHeader>
            <CardContent>{renderSummaryTable()}</CardContent>
          </Card>
        </div>
      </div>
      <Toaster richColors closeButton />
    </AppLayout>
  );
}