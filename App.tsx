import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { RouletteWheel, RouletteWheelHandle, WheelTask } from './components/RouletteWheel';

function createId(): string {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function App() {
  const [title, setTitle] = useState('');
  const [weightText, setWeightText] = useState('1');
  const [tasks, setTasks] = useState<WheelTask[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [lastPick, setLastPick] = useState<string | null>(null);
  const wheelRef = useRef<RouletteWheelHandle>(null);

  const addTask = useCallback(() => {
    const t = title.trim();
    if (!t) {
      Alert.alert('提示', '请先填写事项名称。');
      return;
    }
    const w = Number(weightText.replace(',', '.'));
    if (!Number.isFinite(w) || w <= 0) {
      Alert.alert('提示', '权重必须是大于 0 的数字。');
      return;
    }
    setTasks((prev) => [...prev, { id: createId(), title: t, weight: w }]);
    setTitle('');
    setWeightText('1');
  }, [title, weightText]);

  const removeTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((x) => x.id !== id));
    setLastPick(null);
  }, []);

  const onSpinEnd = useCallback((index: number) => {
    const picked = tasks[index];
    if (picked) setLastPick(picked.title);
  }, [tasks]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.h1}>任务轮盘</Text>
            <Text style={styles.sub}>添加待办与权重，转动轮盘按概率抽取下一项。</Text>

            <View style={styles.card}>
              <Text style={styles.label}>事项</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="例如：整理房间"
                placeholderTextColor="#64748b"
                style={styles.input}
                returnKeyType="next"
              />
              <Text style={[styles.label, styles.mt]}>权重（越大越容易被转到）</Text>
              <TextInput
                value={weightText}
                onChangeText={setWeightText}
                placeholder="1"
                placeholderTextColor="#64748b"
                keyboardType="decimal-pad"
                style={styles.input}
              />
              <Pressable style={styles.primaryBtn} onPress={addTask}>
                <Text style={styles.primaryBtnText}>添加到列表</Text>
              </Pressable>
            </View>

            <Text style={styles.section}>当前列表</Text>
            {tasks.length === 0 ? (
              <Text style={styles.empty}>还没有事项，先在上面添加至少一项。</Text>
            ) : (
              tasks.map((task) => (
                <View key={task.id} style={styles.row}>
                  <View style={styles.rowMain}>
                    <Text style={styles.rowTitle}>{task.title}</Text>
                    <Text style={styles.rowMeta}>权重 {task.weight}</Text>
                  </View>
                  <Pressable onPress={() => removeTask(task.id)} hitSlop={8}>
                    <Text style={styles.remove}>移除</Text>
                  </Pressable>
                </View>
              ))
            )}

            <View style={styles.wheelWrap}>
              <RouletteWheel
                ref={wheelRef}
                tasks={tasks}
                size={300}
                onSpinEnd={onSpinEnd}
                onSpinningChange={setSpinning}
              />
            </View>

            <Pressable
              style={[styles.spinBtn, (spinning || tasks.length === 0) && styles.spinBtnDisabled]}
              disabled={spinning || tasks.length === 0}
              onPress={() => wheelRef.current?.spin()}
            >
              <Text style={styles.spinBtnText}>{spinning ? '转动中…' : '转动轮盘'}</Text>
            </Pressable>

            {lastPick ? (
              <View style={styles.result}>
                <Text style={styles.resultLabel}>本次结果</Text>
                <Text style={styles.resultValue}>{lastPick}</Text>
              </View>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: '#020617' },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  h1: {
    marginTop: 8,
    fontSize: 28,
    fontWeight: '800',
    color: '#f8fafc',
    letterSpacing: 0.5,
  },
  sub: {
    marginTop: 8,
    fontSize: 15,
    color: '#94a3b8',
    lineHeight: 22,
  },
  card: {
    marginTop: 20,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#cbd5e1',
  },
  mt: { marginTop: 12 },
  input: {
    marginTop: 6,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#334155',
    color: '#f8fafc',
    fontSize: 16,
  },
  primaryBtn: {
    marginTop: 16,
    backgroundColor: '#6366f1',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
  },
  section: {
    marginTop: 28,
    fontSize: 16,
    fontWeight: '700',
    color: '#e2e8f0',
  },
  empty: {
    marginTop: 10,
    color: '#64748b',
    fontSize: 14,
  },
  row: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  rowMain: { flex: 1, paddingRight: 12 },
  rowTitle: { color: '#f1f5f9', fontSize: 16, fontWeight: '600' },
  rowMeta: { marginTop: 4, color: '#94a3b8', fontSize: 13 },
  remove: { color: '#f87171', fontSize: 14, fontWeight: '600' },
  wheelWrap: {
    marginTop: 28,
    alignItems: 'center',
  },
  spinBtn: {
    marginTop: 20,
    backgroundColor: '#22c55e',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  spinBtnDisabled: {
    opacity: 0.45,
  },
  spinBtnText: {
    color: '#052e16',
    fontSize: 17,
    fontWeight: '800',
  },
  result: {
    marginTop: 20,
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#172554',
    borderWidth: 1,
    borderColor: '#312e81',
  },
  resultLabel: { color: '#a5b4fc', fontSize: 13, fontWeight: '600' },
  resultValue: { marginTop: 6, color: '#eef2ff', fontSize: 20, fontWeight: '800' },
});
