import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { useApp } from '../context/AppContext';
import { BackupData } from '../types';

const PRIMARY_COLOR = '#2BEE2B';

const SettingsScreen: React.FC = () => {
  const { state, exportData, importData } = useApp();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const backup = exportData();
      const jsonString = JSON.stringify(backup, null, 2);
      
      const date = new Date().toISOString().split('T')[0];
      const filename = `greenday_backup_${date}.json`;
      const fileUri = FileSystem.cacheDirectory + filename;
      
      // Write to cache directory first
      await FileSystem.writeAsStringAsync(fileUri, jsonString, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      // Check if sharing is available
      const isSharingAvailable = await Sharing.isAvailableAsync();
      
      if (isSharingAvailable) {
        // Use sharing to let user save/share the file
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: '백업 파일 저장',
          UTI: 'public.json',
        });
        Alert.alert('완료', '백업 파일을 저장하거나 공유할 수 있습니다.');
      } else {
        Alert.alert('오류', '이 기기에서는 파일 공유를 사용할 수 없습니다.');
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('오류', '백업 파일 생성에 실패했습니다.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async () => {
    setIsImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      
      if (result.canceled) {
        setIsImporting(false);
        return;
      }
      
      const file = result.assets[0];
      
      if (!file.name.endsWith('.json')) {
        Alert.alert('오류', 'JSON 파일만 선택할 수 있습니다.');
        setIsImporting(false);
        return;
      }
      
      const content = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      const backup: BackupData = JSON.parse(content);
      
      Alert.alert(
        '백업 불러오기',
        '현재 데이터가 백업 데이터로 교체됩니다. 계속하시겠습니까?',
        [
          {
            text: '취소',
            style: 'cancel',
          },
          {
            text: '불러오기',
            onPress: () => {
              const importResult = importData(backup);
              if (importResult.success) {
                Alert.alert('완료', importResult.message);
              } else {
                Alert.alert('오류', importResult.message);
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Import error:', error);
      Alert.alert('오류', '백업 파일을 읽는 중 오류가 발생했습니다.');
    } finally {
      setIsImporting(false);
    }
  };

  const getDataSummary = () => {
    return {
      diaries: state.diaryEntries.length,
      schedules: state.scheduleEvents.length,
      notes: state.notes.length,
    };
  };

  const summary = getDataSummary();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8faf8' }}>
      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      >
        {/* Header */}
        <View style={{ paddingTop: 24, paddingBottom: 16 }}>
          <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#1f2937' }}>
            설정
          </Text>
          <Text style={{ color: '#6b7280', marginTop: 4 }}>
            데이터 백업 및 복원
          </Text>
        </View>

        {/* Data Summary Card */}
        <View
          style={{
            backgroundColor: 'white',
            borderRadius: 16,
            padding: 20,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <MaterialCommunityIcons name="database" size={24} color={PRIMARY_COLOR} />
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#1f2937', marginLeft: 8 }}>
              현재 데이터
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ 
              flex: 1, 
              alignItems: 'center', 
              padding: 12, 
              backgroundColor: '#f3f4f6', 
              borderRadius: 12,
              marginRight: 8,
            }}>
              <Text style={{ fontSize: 24, fontWeight: 'bold', color: PRIMARY_COLOR }}>
                {summary.diaries}
              </Text>
              <Text style={{ fontSize: 12, color: '#6b7280' }}>일기</Text>
            </View>
            <View style={{ 
              flex: 1, 
              alignItems: 'center', 
              padding: 12, 
              backgroundColor: '#f3f4f6', 
              borderRadius: 12,
              marginHorizontal: 4,
            }}>
              <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#3b82f6' }}>
                {summary.schedules}
              </Text>
              <Text style={{ fontSize: 12, color: '#6b7280' }}>일정</Text>
            </View>
            <View style={{ 
              flex: 1, 
              alignItems: 'center', 
              padding: 12, 
              backgroundColor: '#f3f4f6', 
              borderRadius: 12,
              marginLeft: 8,
            }}>
              <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#f59e0b' }}>
                {summary.notes}
              </Text>
              <Text style={{ fontSize: 12, color: '#6b7280' }}>노트</Text>
            </View>
          </View>
        </View>

        {/* Export Section */}
        <View
          style={{
            backgroundColor: 'white',
            borderRadius: 16,
            padding: 20,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <MaterialCommunityIcons name="cloud-download" size={24} color={PRIMARY_COLOR} />
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#1f2937', marginLeft: 8 }}>
              백업 내보내기
            </Text>
          </View>
          <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 16 }}>
            모든 데이터를 JSON 파일로 내보냅니다. 파일을 다른 앱이나 클라우드에 저장할 수 있습니다.
          </Text>
          <TouchableOpacity
            onPress={handleExport}
            disabled={isExporting}
            style={{
              backgroundColor: PRIMARY_COLOR,
              paddingVertical: 14,
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: isExporting ? 0.7 : 1,
            }}
          >
            {isExporting ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <MaterialCommunityIcons name="download" size={20} color="white" />
                <Text style={{ color: 'white', fontWeight: '600', marginLeft: 8 }}>
                  백업 파일 내보내기
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Import Section */}
        <View
          style={{
            backgroundColor: 'white',
            borderRadius: 16,
            padding: 20,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <MaterialCommunityIcons name="cloud-upload" size={24} color="#3b82f6" />
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#1f2937', marginLeft: 8 }}>
              백업 불러오기
            </Text>
          </View>
          <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 12 }}>
            이전에 내보낸 백업 파일을 선택하여 데이터를 복원합니다.
          </Text>
          <View
            style={{
              backgroundColor: '#fef3c7',
              borderWidth: 1,
              borderColor: '#fcd34d',
              borderRadius: 12,
              padding: 12,
              marginBottom: 16,
              flexDirection: 'row',
              alignItems: 'flex-start',
            }}
          >
            <MaterialCommunityIcons name="alert" size={20} color="#f59e0b" />
            <Text style={{ flex: 1, fontSize: 13, color: '#92400e', marginLeft: 8 }}>
              주의: 불러오기를 하면 현재 데이터가 모두 교체됩니다. 먼저 현재 데이터를 백업해 두세요.
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleImport}
            disabled={isImporting}
            style={{
              backgroundColor: '#3b82f6',
              paddingVertical: 14,
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: isImporting ? 0.7 : 1,
            }}
          >
            {isImporting ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <MaterialCommunityIcons name="upload" size={20} color="white" />
                <Text style={{ color: 'white', fontWeight: '600', marginLeft: 8 }}>
                  백업 파일 선택
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* App Info */}
        <View
          style={{
            backgroundColor: '#f3f4f6',
            borderRadius: 16,
            padding: 20,
            alignItems: 'center',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 24 }}>🌿</Text>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#4b5563', marginLeft: 8 }}>
              GreenDay Diary
            </Text>
          </View>
          <Text style={{ fontSize: 14, color: '#9ca3af' }}>버전 1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SettingsScreen;
