import { useState, useRef } from "react";
import { Upload, Button, message, Table, Progress, Select } from "antd";
import {
  UploadOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import * as XLSX from "xlsx";
import CryptoJS from "crypto-js";
import request from "../utils/request"; // 引入刚才创建的 request

const App = () => {
  const [data, setData] = useState([]); // 原始表格数据
  const [columns, setColumns] = useState([]); // 表格列定义
  const [loading, setLoading] = useState(false); // 上传文件 loading
  const [requesting, setRequesting] = useState(false); // 批量请求进行中状态
  const [progress, setProgress] = useState(0); // 请求进度 0-100
  const [selectedColumn, setSelectedColumn] = useState(null); // 用户选择的用于请求的列 key
  const [successCount, setSuccessCount] = useState(0);
  const [failCount, setFailCount] = useState(0);
  const [exportExcelList, setExportExcelList] = useState([]); // 存储请求结果数据
  const stopRef = useRef(false); // 用于跟踪是否应该停止

  // --- 原有上传逻辑 ---
  const beforeUpload = (file) => {
    const isExcel =
      file.type ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      file.type === "application/vnd.ms-excel" ||
      file.name.endsWith(".xlsx") ||
      file.name.endsWith(".xls");
    if (!isExcel) {
      message.error("你只能上传 Excel 文件!");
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

        if (jsonData.length > 0) {
          const headers = jsonData[0];
          const rows = jsonData.slice(1);

          const tableColumns = headers.map((header, index) => ({
            title: header || `Column ${index + 1}`,
            dataIndex: index,
            key: index,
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
          setData(tableData);
          // 默认选中第一列作为请求参数列
          if (tableColumns.length > 0) {
            setSelectedColumn(tableColumns[0].key);
          }
          message.success(
            "Excel 读取成功！请选择一列作为请求参数，然后点击开始。",
          );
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
    if (data.length === 0) {
      message.warning("没有数据可请求");
      return;
    }

    setRequesting(true);
    setProgress(0);
    setSuccessCount(0);
    setFailCount(0);
    setExportExcelList([]); // 清空之前的结果
    stopRef.current = false; // 重置停止标志

    const total = data.length;

    const resultList = [];

    // 串行请求：一个接一个地发，避免被封 IP 或触发频率限制
    for (let i = 0; i < total; i++) {
      // 检查是否被用户手动停止（如果需要停止功能，可以加一个 ref 标志位）
      if (stopRef.current) {
        console.log('用户已停止请求');
        break;
      }

      const item = data[i];
      const paramValue = item[selectedColumn];

      // 如果该单元格为空，跳过
      if (!paramValue) {
        console.warn(`第 ${i + 1} 行数据为空，跳过`);
        // 更新进度但不请求
        setProgress(Math.round(((i + 1) / total) * 100));
        continue;
      }

      try {
        // 发起请求
        console.log(`正在处理第 ${i + 1} 行，参数值:`, paramValue);
        const res = await fetchInfoByParam(paramValue);
        if (res) {
          const decryptedInfo = h(res);
          if (decryptedInfo) {
            const parsedInfo = JSON.parse(decryptedInfo);
            if (parsedInfo?.code === 200) {
              setSuccessCount((prev) => prev + 1);
              if (Array.isArray(parsedInfo.data.list)) {
                console.log("解密后的数据:", parsedInfo.data.list);
                const array = parsedInfo.data.list;
                for (let index = 0; index < array.length; index++) {
                  const element = array[index];
                  const obj = {
                    "姓名": element.RY_NAME,
                    "身份证号": paramValue,
                    "注册类别": element.REG_TYPE_NAME,
                    "注册号(执业印章号)": element.REG_SEAL_CODE,
                    "注册证书所在单位名称": element.REG_QYMC
                  };
                  resultList.push(obj);
                  // try {
                  //   const detail = await fetchDetailByParam(element.RY_ID);
                  //   if (detail) {
                  //     const decryptedDetail = h(detail);
                  //     if (decryptedDetail) {
                  //       const parsedDetail = JSON.parse(decryptedDetail);
                  //       console.log("解密后的数据:", parsedDetail);
                  //     }
                  //   }
                  // } catch (error) {
                  //   console.error(`请求第 ${i + 1} 行详情数据失败:`, error);
                  // } finally {
                  //   await new Promise((resolve) => setTimeout(resolve, 500));
                  // }
                }
              }
            } else {
              setFailCount((prev) => prev + 1);
              console.warn(`第 ${i + 1} 行请求成功但数据格式异常`, parsedInfo);
            }
          } else {
            console.warn(`第 ${i + 1} 行数据解密失败`);
            setFailCount((prev) => prev + 1);
          }
        } else {
          setFailCount((prev) => prev + 1);
          console.warn(`第 ${i + 1} 行请求成功但没有数据返回`);
        }
      } catch (error) {
        console.error(`请求第 ${i + 1} 行数据失败:`, error);
        setFailCount((prev) => prev + 1);
        // 可以选择遇到错误是否继续，这里选择继续
      } finally {
        // 更新进度
        setProgress(Math.round(((i + 1) / total) * 100));

        // 【重要】延时处理，防止请求过快被服务器拒绝
        // 例如延时 500ms - 1000ms
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    setExportExcelList(resultList);
    setRequesting(false);
    stopRef.current = false;
    message.info(`处理完成。成功: ${successCount}, 失败: ${failCount}`);
  };

  const handleStopRequests = () => {
    stopRef.current = true;
    setRequesting(false);
    message.warning("正在停止...当前请求完成后将停止");
  };

  const handleExportExcel = () => {
    if (exportExcelList.length === 0) {
      message.warning("没有数据可导出");
      return;
    }

    try {
      // 创建工作簿
      const wb = XLSX.utils.book_new();
      
      // 将数据转换为工作表
      const ws = XLSX.utils.json_to_sheet(exportExcelList);
      
      // 设置列宽
      const colWidths = [
        { wch: 15 }, // 姓名
        { wch: 25 }, // 身份证号
        { wch: 20 }, // 注册类别
        { wch: 30 }, // 注册号
        { wch: 40 }, // 单位名称
      ];
      ws['!cols'] = colWidths;
      
      // 将工作表添加到工作簿
      XLSX.utils.book_append_sheet(wb, ws, "人员信息");
      
      // 生成文件名（带时间戳）
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      const fileName = `人员信息_${timestamp}.xlsx`;
      
      // 导出文件
      XLSX.writeFile(wb, fileName);
      
      message.success(`成功导出 ${exportExcelList.length} 条数据`);
    } catch (error) {
      console.error("导出失败:", error);
      message.error("导出失败");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <div style={{ marginBottom: 20 }}>
        <Upload
          beforeUpload={beforeUpload}
          customRequest={customRequest}
          showUploadList={false}
          accept=".xlsx,.xls"
          disabled={requesting} // 请求中禁止上传
        >
          <Button
            icon={<UploadOutlined />}
            loading={loading}
            disabled={requesting}
          >
            上传 Excel 文件
          </Button>
        </Upload>
      </div>

      {/* 2. 配置与操作区域 */}
      {data.length > 0 && (
        <div
          style={{
            marginBottom: 20,
            padding: 15,
            background: "#f5f5f5",
            borderRadius: 4,
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <span>选择参数字段:</span>
            <Select
              style={{ width: 200 }}
              value={selectedColumn}
              onChange={setSelectedColumn}
              disabled={requesting}
              options={columns.map((col) => ({
                label: col.title,
                value: col.key,
              }))}
            />

            {!requesting ? (
              <Button
                type="primary"
                icon={<PlayCircleOutlined />}
                onClick={handleStartRequests}
              >
                开始批量请求
              </Button>
            ) : (
              <Button
                danger
                icon={<PauseCircleOutlined />}
                onClick={handleStopRequests}
              >
                停止
              </Button>
            )}

            {exportExcelList.length > 0 && !requesting && (
              <Button
                type="default"
                icon={<DownloadOutlined />}
                onClick={handleExportExcel}
              >
                导出Excel ({exportExcelList.length})
              </Button>
            )}
          </div>

          {/* 进度条 */}
          {requesting && (
            <div>
              <Progress percent={progress} status="active" />
              <div style={{ marginTop: 5, fontSize: 12, color: "#666" }}>
                成功: {successCount} | 失败: {failCount} | 总计: {data.length}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. 数据预览表格 */}
      {data.length > 0 && (
        <div style={{ marginTop: "20px" }}>
          <h3>数据预览:</h3>
          <Table
            columns={columns}
            dataSource={data}
            pagination={{
              pageSize: 10,
              showSizeChanger: false,
              showQuickJumper: false,
              showTotal: (total) => `共 ${total} 条数据`,
              pageSizeOptions: ['10', '20', '50', '100'],
            }}
            scroll={{ x: "max-content" }}
            size="small"
          />
        </div>
      )}
    </div>
  );
};

export default App;
