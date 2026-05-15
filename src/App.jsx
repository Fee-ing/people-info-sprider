import { useState, useRef, useMemo, useEffect } from "react";
import { Upload, Button, message, Table, Progress, Select, Divider, Tag, Space, Typography, Modal } from "antd";
import {
  UploadOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  DownloadOutlined,
  InboxOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  TableOutlined,
  SyncOutlined,
  QuestionCircleOutlined
} from "@ant-design/icons";
import * as XLSX from "xlsx";
import CryptoJS from "crypto-js";
import request from "./utils/request"; // 引入刚才创建的 request
import "./App.less";

const { Dragger } = Upload;
const { Text } = Typography;

const KEY_MAP = {
  'RY_NAME': '姓名',
  'RY_CARDNO': '身份证号',
  'REG_TYPE_NAME': '注册类别',
  'REG_SEAL_CODE': '注册号(执业印章号)',
  'REG_QYMC': '注册证书所在单位名称',
};

const App = () => {
  const [isUploaded, setIsUploaded] = useState(false);
  const [excelData, setExcelData] = useState([]); // 原始表格数据
  const [columns, setColumns] = useState([]); // 表格列定义
  const [loading, setLoading] = useState(false); // 上传文件 loading
  const [requesting, setRequesting] = useState(false); // 批量请求进行中状态
  const [progress, setProgress] = useState(0); // 请求进度 0-100
  const [selectedColumn, setSelectedColumn] = useState(null); 
  const [successList, setSuccessList] = useState([]); // 存储请求结果数据
  const [failList, setFailList] = useState([]);
  const [noDataList, setNoDataList] = useState([]);
  const [history, setHistory] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalTableData, setModalTableData] = useState({ columns: [], data: []});
  const stopRef = useRef(false);

  const handleNetworkChange = () => {
    if (!navigator.onLine) {
      message.error('检测到网络连接已断开，正在停止请求...');
      stopRef.current = true;
      setRequesting(false);
    } else {
      console.log('网络已恢复连接');
    }
  };

  // 新增：监听网络状态
  useEffect(() => {
    window.addEventListener('online', handleNetworkChange);
    window.addEventListener('offline', handleNetworkChange);

    return () => {
      window.removeEventListener('online', handleNetworkChange);
      window.removeEventListener('offline', handleNetworkChange);
    };
  }, []);

  const beforeUpload = (file) => {
    const isExcel =
      file.type ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      file.type === "application/vnd.ms-excel" ||
      file.name.endsWith(".xlsx") ||
      file.name.endsWith(".xls");
    if (!isExcel) {
      message.error("只能上传 Excel 文件!");
      return false;
    }
    return true;
  };

  const customRequest = async ({ file, onSuccess }) => {
    setLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target.result;
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        if (jsonData.length > 1) {
          const headers = jsonData[0];
          const rows = jsonData.slice(1);

          const tableColumns = headers.map((header, index) => ({
            title: header || `Column ${index + 1}`,
            dataIndex: index,
            key: index
          }));

          const tableData = rows.map((row, rowIndex) => {
            const obj = {};
            headers.forEach((header, colIndex) => {
              obj[colIndex] = row[colIndex];
            });
            obj.key = rowIndex;
            return obj;
          });
          
          setColumns(tableColumns);
          setExcelData(tableData);
          if (!isUploaded && tableData.length > 0) setIsUploaded(true);
          // 默认选中第一列作为请求参数列
          if (tableColumns.length > 0) {
            setSelectedColumn(tableColumns[0].key);
          }
        } else {
          message.error("上传的表格中无数据，请重新上传");
        }
      } catch (error) {
        console.error("解析失败:", error);
        message.error("解析失败");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
    setTimeout(() => onSuccess("ok"), 500);
  };

  const fetchInfoByParam = async (paramValue) => {
    const response = await request.get("/webApi/dataservice/query/staff/list", {
      params: {
        pg: 0,
        pgsz: 15,
        total: 0,
        complexname: paramValue, // 使用 Excel 中的值作为参数
        ry_cardno: paramValue, // 其他参数根据需要添加
      },
      headers: {
        'accept': 'application/json, text/plain, */*',
        'accept-language': 'zh-CN,zh;q=0.9',
        'accesstoken': '',
        'timeout': '30000',
        'v': '231012',
      },
    });
    return response;
  };

  const fetchDetailByParam = async (paramValue) => {
    const response = await request.get("/webApi/dataservice/query/staff/staffDetailAndTrack", {
      params: {
        staffId: paramValue,
      },
      headers: {
        'accept': 'application/json, text/plain, */*',
        'accept-language': 'zh-CN,zh;q=0.9',
        'accesstoken': '',
        'timeout': '30000',
        'v': '231012',
      },
    });
    return response;
  };

  const h = (t) => {
    try {
      // 检查输入是否为有效字符串
      if (!t || typeof t !== 'string') {
        console.warn('无效的加密数据:', t);
        return null;
      }

      var e = CryptoJS.enc.Hex.parse(t),
        n = CryptoJS.enc.Base64.stringify(e),
        f = CryptoJS.enc.Utf8.parse("Dt8j9wGw%6HbxfFn"),
        m = CryptoJS.enc.Utf8.parse("0123456789ABCDEF"),
        a = CryptoJS.AES.decrypt(n, f, {
          iv: m,
          mode: CryptoJS.mode.CBC,
          padding: CryptoJS.pad.Pkcs7,
        }),
        r = a.toString(CryptoJS.enc.Utf8);
      
      // 检查解密结果是否为空
      if (!r) {
        console.warn('解密结果为空');
        return null;
      }
      
      return r;
    } catch (error) {
      console.error('解密失败:', error, '原始数据:', t);
      return null;
    }
  }

  const handleStartRequests = async () => {
    if (!selectedColumn && selectedColumn !== 0) {
      message.warning("请先选择一列作为请求参数");
      return;
    }
    if (excelData.length === 0) {
      message.warning("没有数据可请求");
      return;
    }
    
    setRequesting(true);
    setProgress(0);
    setSuccessList([]);
    setFailList([]);
    setNoDataList([]);
    setHistory([]);
    stopRef.current = false;

    const _successList = [];
    const _failList = [];
    const _noDataList = [];
    const _history = [];

    const total = excelData.length;

    for (let i = 0; i < total; i++) {
      if (stopRef.current) {
        _history.unshift({ status: 'processing', message: '已停止请求' });
        setHistory([..._history]);
        break;
      }

      const item = excelData[i];
      const paramValue = item[selectedColumn];

      if (paramValue) {
        try {
          _history.unshift({ status: 'processing', message: `开始查询第 ${i + 1} 行，${columns[selectedColumn].title}：${paramValue}` });
          setHistory([..._history]);
          const res = await fetchInfoByParam(paramValue);
          if (res) {
            const decryptedInfo = h(res);
            if (decryptedInfo) {
              const parsedInfo = JSON.parse(decryptedInfo);
              if (parsedInfo?.code === 200) {
                if (Array.isArray(parsedInfo.data.list)) {
                  if (parsedInfo.data.list.length > 0) {
                    _history.unshift({
                      status: 'success',
                      message: `第 ${i + 1} 行查询成功，共${parsedInfo.data.list.length}条数据`,
                    });
                    setHistory([..._history]);

                    const array = parsedInfo.data.list;
                    for (let index = 0; index < array.length; index++) {
                      const element = array[index];
                      for (const key in element) {
                        if (Object.hasOwn(element, key) && KEY_MAP[key] === columns[selectedColumn].title) {
                          element[key] = paramValue;
                        }
                      }

                      _successList.push(element);
                      setSuccessList([..._successList]);
                    }
                  } else {
                    _history.unshift({
                      status: 'success',
                      message: `第 ${i + 1} 行查询成功，无数据`,
                    });
                    setHistory([..._history]);

                    _noDataList.push(excelData[i]);
                    setNoDataList([..._noDataList]);
                  }
                }
              } else {
                _history.unshift({
                  status: 'danger',
                  message: `第 ${i + 1} 行查询成功，但数据格式异常`,
                });
                setHistory([..._history]);

                _failList.push(excelData[i]);
                setFailList([..._failList]);
              }
            } else {
              _history.unshift({
                status: 'danger',
                message: `第 ${i + 1} 行查询成功，但数据解密失败`,
              });
              setHistory([..._history]);

              _failList.push(excelData[i]);
              setFailList([..._failList]);
            }
          } else {
            _history.unshift({
              status: 'danger',
              message: `第 ${i + 1} 行查询成功，但无数据`,
            });
            setHistory([..._history]);
            
            _failList.push(excelData[i]);
            setFailList([..._failList]);
          }
        } catch (error) {
          _history.unshift({
            status: 'danger',
            message: `第 ${i + 1} 行查询失败: ${error.message}`,
          });
          setHistory([..._history]);

          _failList.push(excelData[i]);
          setFailList([..._failList]);
        } finally {
          setProgress(parseFloat(((i + 1) / total * 100).toFixed(1)));

          // 【优化】随机延时 800ms - 1500ms，模拟人类操作，降低被封概率
          const randomDelay = Math.floor(Math.random() * 500) + 500;
          await new Promise((resolve) => setTimeout(resolve, randomDelay));
        }
      } else {
        _history.unshift({ status: 'warning', message: `第 ${i + 1} 行数据为空，跳过` });
        setHistory([..._history]);
        // 更新进度但不请求
        setProgress(parseFloat(((i + 1) / total * 100).toFixed(1)));

        _failList.push(excelData[i]);
        setFailList([..._failList]);
      }
    }

    setRequesting(false);
    stopRef.current = false;
    message.success(`查询完成`);
  };

  const handleStopRequests = () => {
    stopRef.current = true;
    setRequesting(false);
    message.warning("正在停止...当前请求完成后将停止");
  };

  const handleExportFailExcel = () => {
    if (failList.length === 0) {
      message.warning("没有数据可导出");
      return;
    }

    try {
      // 创建工作簿
      const wb = XLSX.utils.book_new();

      const list = [];
      failList.forEach((item, index) => {
        list.push({
          [columns[index].title]: item[columns[index].dataIndex],
        });
      });
      
      // 将数据转换为工作表
      const ws = XLSX.utils.json_to_sheet(list);
      
      // 将工作表添加到工作簿
      XLSX.utils.book_append_sheet(wb, ws, "解析失败数据");
      
      // 生成文件名（带时间戳）
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      const fileName = `解析失败人员信息_${timestamp}.xlsx`;
      
      // 导出文件
      XLSX.writeFile(wb, fileName);
      
      message.success(`导出成功`);
    } catch (error) {
      console.error("导出失败:", error);
      message.error("导出失败");
    }
  };

  const handleExportNoDataExcel = () => {
    if (noDataList.length === 0) {
      message.warning("没有数据可导出");
      return;
    }

    try {
      // 创建工作簿
      const wb = XLSX.utils.book_new();

      const list = [];
      noDataList.forEach((item, index) => {
        list.push({
          [columns[index].title]: item[columns[index].dataIndex],
        });
      });
      
      // 将数据转换为工作表
      const ws = XLSX.utils.json_to_sheet(list);
      
      // 将工作表添加到工作簿
      XLSX.utils.book_append_sheet(wb, ws, "解析失败数据");
      
      // 生成文件名（带时间戳）
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      const fileName = `无数据人员信息_${timestamp}.xlsx`;
      
      // 导出文件
      XLSX.writeFile(wb, fileName);
      
      message.success(`导出成功`);
    } catch (error) {
      console.error("导出失败:", error);
      message.error("导出失败");
    }
  };

  const handleShowExportSuccess = () => {
    if (successList.length === 0) {
      message.warning("没有数据可导出");
      return;
    }

    const columns = [];
    const data = [];
    const arr = Object.keys(KEY_MAP);

    successList.forEach((item, index) => {
      const obj = { key: index };
      arr.forEach((key) => {
        if (item[key]) {
          columns.push({
            title: KEY_MAP[key],
            dataIndex: key,
            key: key,
          });
          obj[key] = item[key];
        }
      });
      data.push(obj);
    });
    
    setModalTableData({ columns, data });
    setShowModal(true);
  }

  const handleExportSuccess = () => {
    try {
      // 创建工作簿
      const wb = XLSX.utils.book_new();

      const list = [];
      const arr = Object.keys(KEY_MAP);
      successList.forEach((item) => { 
        const obj = {};
        arr.forEach((key) => {
          if (item[key]) obj[KEY_MAP[key]] = item[key];
        });
        list.push(obj);
      });
      
      // 将数据转换为工作表
      const ws = XLSX.utils.json_to_sheet(list);
      
      // 将工作表添加到工作簿
      XLSX.utils.book_append_sheet(wb, ws, "人员信息");
      
      // 生成文件名（带时间戳）
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      const fileName = `人员信息_${timestamp}.xlsx`;
      
      // 导出文件
      XLSX.writeFile(wb, fileName);
      
      message.success(`导出成功`);
    } catch (error) {
      console.error("导出失败:", error);
      message.error("导出失败");
    } finally {
      setShowModal(false);
      setModalTableData({ data: [], columns: [] });
    }
  };

  const displayColumns = useMemo(() => {
    return columns.map(col => ({
      ...col,
      onCell: (record) => {
        if (selectedColumn === col.key) {
          return {
            style: {
              backgroundColor: '#e6f7ff',
              fontWeight: 500,
            }
          };
        }
        return {};
      },
      onHeaderCell: () => {
        if (selectedColumn === col.key) {
          return { style: { backgroundColor: '#bae7ff', fontWeight: 'bold' } };
        }
        return {};
      }
    }));
  }, [columns, selectedColumn]);

  return (
    <div className={`app ${isUploaded ? '' : 'no-uploaded'}`}>
      <div className="upload-wrapper">
        <Dragger
          className="upload-dragger"
          name="file"
          accept=".xlsx,.xls"
          multiple={false}
          disabled={requesting}
          beforeUpload={beforeUpload}
          customRequest={customRequest}
          showUploadList={false}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">点击或拖拽文件到此区域</p>
          <p className="ant-upload-hint">上传的表格文件须包含查询内容的列</p>
        </Dragger>

        {isUploaded && <div className="upload-options">
          <Select
            style={{ width: 200 }}
            value={selectedColumn}
            onChange={setSelectedColumn}
            disabled={requesting}
            size="large"
            options={columns.map((col) => ({
              label: col.title,
              value: col.key,
            }))}
          />

          {!requesting ? (
            <Button
              type="primary"
              size="large"
              style={{ width: '100%' }}
              icon={<PlayCircleOutlined />}
              onClick={handleStartRequests}
            >
              开始批量请求
            </Button>
          ) : (
            <Button
              danger
              size="large"
              style={{ width: '100%' }}
              icon={<SyncOutlined spin />}
              onClick={handleStopRequests}
            >
              停止
            </Button>
          )}
        </div>}
      </div>

      {excelData.length > 0 && <>
        <Divider style={{ margin: '40px 0' }}>导入数据</Divider>

        <Table
          columns={displayColumns}
          dataSource={excelData}
          pagination={{
            pageSize: 10,
            showSizeChanger: false,
            showQuickJumper: false,
            showTotal: (total) => `共 ${total} 条数据`,
          }}
          scroll={{ x: "max-content" }}
          size="small"
        />
        
      </>}

      {history.length > 0 && <>
        <Divider style={{ margin: '40px 0' }}>数据查询</Divider>

        <div className="progress-wrapper">
          <Tag color="processing" icon={<TableOutlined />}>进度：{successList.length} / {excelData.length}</Tag>

          <Progress
            percent={progress}
            status="active"
            format={(percent) => `${percent}%`}
            style={{ margin: '0 20px' }}
          />

          <Space size={20}>

            <Space size={10}>

              <Tag color="error" icon={<CloseCircleOutlined />}>失败：{failList.length}</Tag>

              <Button
                type="primary"
                danger
                size="small"
                shape="circle"
                disabled={failList.length === 0 || requesting}
                icon={<DownloadOutlined />}
                onClick={handleExportFailExcel}
              />
            </Space>

            <Space size={10}>

              <Tag color="warning" icon={<QuestionCircleOutlined />}>无数据：{noDataList.length}</Tag>

              <Button
                type="primary"
                color="yellow"
                variant="solid"
                size="small"
                shape="circle"
                disabled={noDataList.length === 0 || requesting}
                icon={<DownloadOutlined />}
                onClick={handleExportNoDataExcel}
              />
            </Space>

            <Space size={10}>
              <Tag color="success" icon={<CheckCircleOutlined />}>成功：{successList.length}</Tag>

              <Button
                type="primary"
                size="small"
                color="green"
                variant="solid"
                shape="circle"
                disabled={successList.length === 0 || requesting}
                icon={<DownloadOutlined />}
                onClick={handleShowExportSuccess}
              />
            </Space>
            
          </Space>
        </div>

        <div style={{ marginTop: 20 }}>
          {requesting && <Tag color="default" icon={<SyncOutlined spin />}>查询中...</Tag>}
          {
            history.map((item, index) => ( 
              <div key={index}>
                <Text type={item.status === 'processing' ? 'secondary' : item.status}>{item.message}</Text>
              </div>
            ))
          }
        </div>
      </>}

      <Modal
        title="导出数据"
        centered
        width={1000}
        open={showModal}
        cancelText="取消"
        okText="导出"
        onOk={handleExportSuccess}
        onCancel={() => setShowModal(false)}
      >
        <Table
          dataSource={modalTableData.data}
          columns={modalTableData.columns}
          pagination={{
            pageSize: 10,
            showSizeChanger: false,
            showQuickJumper: false,
            showTotal: (total) => `共 ${total} 条数据`,
          }}
          scroll={{ x: "max-content" }}
          size="small"
        />
      </Modal>
    </div>
  );
};

export default App;