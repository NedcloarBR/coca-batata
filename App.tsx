import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface Contribution {
  id: string;
  name: string;
  type: 'batata' | 'coca';
  quantity: number;
  createdAt: string;
}

interface PersonScore {
  name: string;
  score: number; // unidades de coca (batata = 2)
  batatas: number;
  cocas: number;
}

const STORAGE_KEY = '@coca_batata_v1';

const COLORS = {
  bg: '#F5F5F0',
  card: '#FFFFFF',
  red: '#E63946',
  yellow: '#F4A227',
  dark: '#1D2130',
  muted: '#8A8FA8',
  border: '#E8E8E8',
  success: '#2EC4B6',
  nextCard: '#1D2130',
};

export default function App() {
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'batata' | 'coca'>('coca');
  const [quantity, setQuantity] = useState('1');

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) setContributions(JSON.parse(raw));
    } catch (_) {}
  };

  const persist = async (data: Contribution[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  };

  const getScores = (): PersonScore[] => {
    const map = new Map<string, PersonScore>();
    for (const c of contributions) {
      const p = map.get(c.name) ?? { name: c.name, score: 0, batatas: 0, cocas: 0 };
      if (c.type === 'batata') {
        p.score += c.quantity * 2;
        p.batatas += c.quantity;
      } else {
        p.score += c.quantity;
        p.cocas += c.quantity;
      }
      map.set(c.name, p);
    }
    return Array.from(map.values()).sort((a, b) => a.score - b.score);
  };

  const getUniqueNames = (): string[] => {
    return [...new Set(contributions.map(c => c.name))];
  };

  const handleAdd = () => {
    const trimmed = name.trim();
    const qty = parseInt(quantity, 10);
    if (!trimmed) return Alert.alert('Ops!', 'Informe o nome da pessoa.');
    if (!qty || qty <= 0) return Alert.alert('Ops!', 'Informe uma quantidade válida.');

    const entry: Contribution = {
      id: Date.now().toString(),
      name: trimmed,
      type,
      quantity: qty,
      createdAt: new Date().toISOString(),
    };
    const updated = [...contributions, entry];
    setContributions(updated);
    persist(updated);
    setAddModalVisible(false);
    setName('');
    setQuantity('1');
    setType('coca');
  };

  const handleDelete = (id: string) => {
    Alert.alert('Remover', 'Deseja remover esta contribuição?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          const updated = contributions.filter(c => c.id !== id);
          setContributions(updated);
          persist(updated);
        },
      },
    ]);
  };

  const handleReset = () => {
    Alert.alert('Resetar tudo', 'Isso vai apagar todo o histórico. Tem certeza?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Resetar',
        style: 'destructive',
        onPress: () => {
          setContributions([]);
          persist([]);
          setHistoryModalVisible(false);
        },
      },
    ]);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  const scores = getScores();
  const nextToBuy = scores[0];
  const maxScore = scores.length > 0 ? Math.max(...scores.map(s => s.score)) : 0;
  const uniqueNames = getUniqueNames();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>🥤 Coca & Batata</Text>
          <Text style={styles.headerSub}>Controle de contribuições</Text>
        </View>
        <TouchableOpacity style={styles.historyBtn} onPress={() => setHistoryModalVisible(true)}>
          <Text style={styles.historyBtnText}>Histórico</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Next to buy card */}
        {scores.length === 0 ? (
          <View style={[styles.nextCard, { backgroundColor: COLORS.muted }]}>
            <Text style={styles.nextLabel}>Nenhuma contribuição ainda</Text>
            <Text style={styles.nextName}>Adicione a primeira! 👇</Text>
          </View>
        ) : (
          <View style={styles.nextCard}>
            <Text style={styles.nextLabel}>PRÓXIMO A COMPRAR</Text>
            <Text style={styles.nextName}>{nextToBuy.name}</Text>
            <Text style={styles.nextDetail}>
              Score atual: {nextToBuy.score} coca{nextToBuy.score !== 1 ? 's' : ''} equivalente
            </Text>
            {maxScore > nextToBuy.score && (
              <View style={styles.nextDebt}>
                <Text style={styles.nextDebtText}>
                  Deve {maxScore - nextToBuy.score} coca{maxScore - nextToBuy.score !== 1 ? 's' : ''} de diferença
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Scoreboard */}
        {scores.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Placar</Text>
            {scores.map((p, i) => {
              const isNext = i === 0;
              const barWidth = maxScore > 0 ? (p.score / maxScore) * 100 : 0;
              return (
                <View key={p.name} style={[styles.scoreCard, isNext && styles.scoreCardNext]}>
                  <View style={styles.scoreCardRow}>
                    <View style={styles.scoreCardLeft}>
                      <Text style={styles.scoreRank}>{i + 1}º</Text>
                      <View>
                        <Text style={styles.scoreName}>{p.name}</Text>
                        <Text style={styles.scoreDetail}>
                          {p.batatas > 0 && `🍟 ${p.batatas} batata${p.batatas !== 1 ? 's' : ''}`}
                          {p.batatas > 0 && p.cocas > 0 && '  '}
                          {p.cocas > 0 && `🥤 ${p.cocas} coca${p.cocas !== 1 ? 's' : ''}`}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.scoreRight}>
                      <Text style={styles.scoreValue}>{p.score}</Text>
                      <Text style={styles.scoreUnit}>pts</Text>
                    </View>
                  </View>
                  <View style={styles.barBg}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${barWidth}%` as any },
                        isNext && { backgroundColor: COLORS.red },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.yellow }]} />
            <Text style={styles.legendText}>1 batata = 2 pontos</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.red }]} />
            <Text style={styles.legendText}>1 coca = 1 ponto</Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setAddModalVisible(true)}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Add Modal */}
      <Modal visible={addModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Nova contribuição</Text>

            {/* Name input */}
            <Text style={styles.inputLabel}>Quem colocou?</Text>
            <TextInput
              style={styles.input}
              placeholder="Nome da pessoa"
              placeholderTextColor={COLORS.muted}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />

            {/* Quick name chips */}
            {uniqueNames.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                {uniqueNames.map(n => (
                  <TouchableOpacity
                    key={n}
                    style={[styles.chip, name === n && styles.chipActive]}
                    onPress={() => setName(n)}
                  >
                    <Text style={[styles.chipText, name === n && styles.chipTextActive]}>{n}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {/* Type toggle */}
            <Text style={styles.inputLabel}>O que colocou?</Text>
            <View style={styles.toggle}>
              <TouchableOpacity
                style={[styles.toggleBtn, type === 'coca' && styles.toggleBtnActiveCoca]}
                onPress={() => setType('coca')}
              >
                <Text style={[styles.toggleText, type === 'coca' && styles.toggleTextActive]}>
                  🥤 Coca
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, type === 'batata' && styles.toggleBtnActiveBatata]}
                onPress={() => setType('batata')}
              >
                <Text style={[styles.toggleText, type === 'batata' && styles.toggleTextActive]}>
                  🍟 Batata
                </Text>
              </TouchableOpacity>
            </View>

            {/* Quantity */}
            <Text style={styles.inputLabel}>Quantidade</Text>
            <View style={styles.qtyRow}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setQuantity(q => String(Math.max(1, parseInt(q || '1') - 1)))}
              >
                <Text style={styles.qtyBtnText}>−</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.qtyInput}
                value={quantity}
                onChangeText={v => setQuantity(v.replace(/[^0-9]/g, ''))}
                keyboardType="numeric"
                textAlign="center"
              />
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setQuantity(q => String(parseInt(q || '0') + 1))}
              >
                <Text style={styles.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>

            {/* Value preview */}
            <View style={styles.preview}>
              <Text style={styles.previewText}>
                Equivale a{' '}
                <Text style={styles.previewHighlight}>
                  {type === 'batata' ? parseInt(quantity || '0') * 2 : parseInt(quantity || '0')} ponto{(type === 'batata' ? parseInt(quantity || '0') * 2 : parseInt(quantity || '0')) !== 1 ? 's' : ''}
                </Text>
              </Text>
            </View>

            {/* Buttons */}
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setAddModalVisible(false);
                  setName('');
                  setQuantity('1');
                  setType('coca');
                }}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleAdd}>
                <Text style={styles.confirmBtnText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* History Modal */}
      <Modal visible={historyModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '85%' }]}>
            <View style={styles.modalHandle} />
            <View style={styles.historyHeader}>
              <Text style={styles.modalTitle}>Histórico</Text>
              {contributions.length > 0 && (
                <TouchableOpacity onPress={handleReset}>
                  <Text style={styles.resetBtn}>Resetar</Text>
                </TouchableOpacity>
              )}
            </View>

            {contributions.length === 0 ? (
              <View style={styles.emptyHistory}>
                <Text style={styles.emptyHistoryText}>Nenhuma contribuição ainda.</Text>
              </View>
            ) : (
              <FlatList
                data={[...contributions].reverse()}
                keyExtractor={c => c.id}
                style={styles.historyList}
                renderItem={({ item }) => (
                  <View style={styles.historyItem}>
                    <View style={[styles.historyDot, { backgroundColor: item.type === 'coca' ? COLORS.red : COLORS.yellow }]} />
                    <View style={styles.historyItemContent}>
                      <Text style={styles.historyItemName}>{item.name}</Text>
                      <Text style={styles.historyItemDetail}>
                        {item.type === 'coca' ? '🥤' : '🍟'} {item.quantity} {item.type} · {formatDate(item.createdAt)}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                      <Text style={styles.deleteBtnText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                )}
              />
            )}

            <TouchableOpacity
              style={[styles.confirmBtn, { margin: 16 }]}
              onPress={() => setHistoryModalVisible(false)}
            >
              <Text style={styles.confirmBtnText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.bg,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.dark,
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  historyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  historyBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.dark,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  nextCard: {
    backgroundColor: COLORS.nextCard,
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
  },
  nextLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  nextName: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  nextDetail: {
    fontSize: 13,
    color: '#8A8FA8',
  },
  nextDebt: {
    marginTop: 12,
    backgroundColor: COLORS.red,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  nextDebtText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.muted,
    letterSpacing: 1,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  scoreCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  scoreCardNext: {
    borderColor: COLORS.red,
    borderWidth: 2,
  },
  scoreCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  scoreCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  scoreRank: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.muted,
    width: 28,
  },
  scoreName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.dark,
    marginBottom: 2,
  },
  scoreDetail: {
    fontSize: 12,
    color: COLORS.muted,
  },
  scoreRight: {
    alignItems: 'flex-end',
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.dark,
    lineHeight: 26,
  },
  scoreUnit: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
  },
  barBg: {
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    height: 4,
    backgroundColor: COLORS.success,
    borderRadius: 2,
  },
  legend: {
    flexDirection: 'row',
    gap: 20,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '500',
  },
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.dark,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabText: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '300',
    lineHeight: 36,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.dark,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  input: {
    marginHorizontal: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.dark,
    backgroundColor: COLORS.bg,
    marginBottom: 10,
  },
  chipScroll: {
    paddingHorizontal: 20,
    marginBottom: 20,
    flexGrow: 0,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginRight: 8,
    backgroundColor: COLORS.bg,
  },
  chipActive: {
    backgroundColor: COLORS.dark,
    borderColor: COLORS.dark,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.dark,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  toggle: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  toggleBtnActiveCoca: {
    backgroundColor: COLORS.red,
  },
  toggleBtnActiveBatata: {
    backgroundColor: COLORS.yellow,
  },
  toggleText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.muted,
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 12,
    gap: 12,
  },
  qtyBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyBtnText: {
    fontSize: 22,
    color: COLORS.dark,
    fontWeight: '400',
    lineHeight: 26,
  },
  qtyInput: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 12,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.dark,
    backgroundColor: COLORS.bg,
  },
  preview: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 12,
    backgroundColor: '#F0F9F8',
    borderRadius: 10,
  },
  previewText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
  },
  previewHighlight: {
    fontWeight: '800',
    color: COLORS.success,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.dark,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: COLORS.dark,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  resetBtn: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.red,
  },
  historyList: {
    maxHeight: 400,
    paddingHorizontal: 20,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  historyDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    flexShrink: 0,
  },
  historyItemContent: {
    flex: 1,
  },
  historyItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.dark,
    marginBottom: 2,
  },
  historyItemDetail: {
    fontSize: 12,
    color: COLORS.muted,
  },
  deleteBtn: {
    padding: 6,
  },
  deleteBtnText: {
    fontSize: 14,
    color: COLORS.muted,
    fontWeight: '600',
  },
  emptyHistory: {
    padding: 40,
    alignItems: 'center',
  },
  emptyHistoryText: {
    fontSize: 14,
    color: COLORS.muted,
  },
});
