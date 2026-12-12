import { StyleSheet, Platform } from 'react-native'

export const CameraStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  text: {
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
    marginTop: 100,
  },
  subText: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
  },
  permissionButton: {
    backgroundColor: '#0080ff',
    padding: 12,
    borderRadius: 8,
    marginTop: 20,
    alignSelf: 'center',
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
  },
  camera: {
    flex: 1,
    width: '100%',
  },
  functionType: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  functionTypeText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  functionTypeIcon: {
    marginRight: 5,
  },
  functionTypeIconDown: {
    marginLeft: 5,
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    zIndex: 10,
  },
  switchCameraButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    right: 20,
    zIndex: 10,
  },
  cameraControls: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 100 : 80,
    left: 0,
    right: 0,
    padding: 20,
    alignItems: 'center',
    zIndex: 10,
  },
  cameraOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '80%',
    marginBottom: 30,
  },
  cameraOption: {
    alignItems: 'center',
  },
  optionText: {
    color: 'white',
    marginTop: 5,
    fontSize: 12,
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 5,
    borderColor: 'white',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'white',
  },
  typeMenuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeMenuContainer: {
    width: '80%',
    maxHeight: '70%',
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  typeMenuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  typeMenuTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  typeMenuList: {
    width: '100%',
  },
  typeMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  typeMenuItemSelected: {
    backgroundColor: '#f0f8ff',
  },
  typeMenuItemIcon: {
    marginRight: 10,
  },
  typeMenuItemContent: {
    flex: 1,
  },
  typeMenuItemText: {
    fontSize: 16,
    color: '#333',
  },
  typeMenuItemTextSelected: {
    fontWeight: 'bold',
    color: '#0080ff',
  },
  typeMenuItemDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  // 会员标签样式
  proTag: {
    backgroundColor: '#0080ff',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 5,
  },
  proTagText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  miniProTag: {
    backgroundColor: '#0080ff',
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 3,
    marginLeft: 5,
    marginRight: 5,
  },
  miniProTagText: {
    color: 'white',
    fontSize: 9,
    fontWeight: 'bold',
  },
  typeMenuTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
})
